import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Minus,
  Palette,
  PenTool,
  Plus,
  Redo2,
  Shapes,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { downloadBlob } from '../lib/share';
import {
  blankDesign,
  FONT_FAMILY,
  FONT_LABEL,
  nid,
  SHAPE_LABEL,
  SIZE_PRESETS,
  TEMPLATES,
  type Align,
  type Bg,
  type Design,
  type El,
  type FontKey,
  type ShapeEl,
  type ShapeKind,
  type TemplateDef,
  type TextEl,
} from './templates';

/* ───────── اندازه‌گیری متن (خارج از رندر) ───────── */
let mcv: HTMLCanvasElement | null = null;
function measureCtx(): CanvasRenderingContext2D {
  if (!mcv) mcv = document.createElement('canvas');
  return mcv.getContext('2d')!;
}
function fontStr(el: TextEl): string {
  return `${el.italic ? 'italic ' : ''}${el.bold ? 700 : 400} ${el.size}px ${FONT_FAMILY[el.font]}`;
}
interface Meas {
  lines: string[];
  lineH: number;
  h: number;
}
type MeasCache = Map<string, { key: string; m: Meas }>;

function measureText(el: TextEl, cache: MeasCache): Meas {
  const key = `${el.text}|${el.font}|${el.size}|${el.bold}|${el.italic}|${el.w}`;
  const prev = cache.get(el.id);
  if (prev && prev.key === key) return prev.m;
  const ctx = measureCtx();
  ctx.font = fontStr(el);
  const maxW = Math.max(20, el.w);
  const lines: string[] = [];
  for (const para of String(el.text).split('\n')) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let line = '';
    for (const wd of words) {
      const t = line ? `${line} ${wd}` : wd;
      if (ctx.measureText(t).width <= maxW || !line) line = t;
      else {
        lines.push(line);
        line = wd;
      }
    }
    if (line) lines.push(line);
  }
  if (!lines.length) lines.push('');
  const lineH = el.size * (el.font === 'nastaliq' ? 1.9 : 1.4);
  const m: Meas = { lines, lineH, h: Math.max(el.size, lines.length * lineH) };
  cache.set(el.id, { key, m });
  return m;
}

/* ───────── رسم صحنه (مشترک بوم و خروجی) ───────── */
interface SceneOpts {
  sel: string | null;
  imgs: Map<string, HTMLImageElement>;
  bgImg: { src: string; img: HTMLImageElement } | null;
  meas: MeasCache;
  k: number;
  ui: number;
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rr);
  } else {
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number): void {
  const rx = w / 2;
  const ry = h / 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 1 : 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * rx * rad;
    const py = cy + Math.sin(a) * ry * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBg(ctx: CanvasRenderingContext2D, d: Design, o: SceneOpts): void {
  const bg = d.bg;
  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, d.w, d.h);
  } else if (bg.type === 'gradient') {
    const a = (bg.angle * Math.PI) / 180;
    const L = Math.abs(d.w * Math.cos(a)) + Math.abs(d.h * Math.sin(a));
    const cx = d.w / 2;
    const cy = d.h / 2;
    const g = ctx.createLinearGradient(cx - (Math.cos(a) * L) / 2, cy - (Math.sin(a) * L) / 2, cx + (Math.cos(a) * L) / 2, cy + (Math.sin(a) * L) / 2);
    g.addColorStop(0, bg.c1);
    g.addColorStop(1, bg.c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, d.w, d.h);
  } else {
    const bi = o.bgImg;
    if (bi && bi.src === bg.src && bi.img.complete && bi.img.naturalWidth) {
      const iw = bi.img.naturalWidth;
      const ih = bi.img.naturalHeight;
      const s = Math.max(d.w / iw, d.h / ih);
      const w = iw * s;
      const h = ih * s;
      ctx.drawImage(bi.img, (d.w - w) / 2, (d.h - h) / 2, w, h);
    } else {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, d.w, d.h);
    }
  }
}

function drawEl(ctx: CanvasRenderingContext2D, el: El, o: SceneOpts): void {
  if (!el.visible) return;
  ctx.save();
  ctx.globalAlpha = el.opacity;
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  ctx.translate(cx, cy);
  ctx.rotate((el.rot * Math.PI) / 180);
  if (el.kind === 'text') {
    const m = measureText(el, o.meas);
    el.h = m.h;
    ctx.font = fontStr(el);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = el.color;
    if (el.shadow) {
      ctx.shadowColor = el.shadowColor;
      ctx.shadowBlur = 16 * o.k;
      ctx.shadowOffsetY = 3 * o.k;
    }
    for (let i = 0; i < m.lines.length; i++) {
      const line = m.lines[i];
      const lw = ctx.measureText(line).width;
      let lx = -el.w / 2;
      if (el.align === 'center') lx = -lw / 2;
      else if (el.align === 'right') lx = el.w / 2 - lw;
      ctx.fillText(line, lx, -m.h / 2 + m.lineH * (i + 0.5));
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  } else if (el.kind === 'shape') {
    const s = el as ShapeEl;
    if (s.shape === 'line') {
      ctx.beginPath();
      ctx.moveTo(-s.w / 2, 0);
      ctx.lineTo(s.w / 2, 0);
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = Math.max(1, s.strokeWidth);
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      if (s.shape === 'rect') roundRectPath(ctx, -s.w / 2, -s.h / 2, s.w, s.h, s.radius);
      else if (s.shape === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse(0, 0, s.w / 2, s.h / 2, 0, 0, Math.PI * 2);
      } else if (s.shape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -s.h / 2);
        ctx.lineTo(s.w / 2, s.h / 2);
        ctx.lineTo(-s.w / 2, s.h / 2);
        ctx.closePath();
      } else {
        starPath(ctx, 0, 0, s.w, s.h);
      }
      ctx.fillStyle = s.fill;
      ctx.fill();
      if (s.strokeWidth > 0 && s.stroke !== 'rgba(0,0,0,0)') {
        ctx.strokeStyle = s.stroke;
        ctx.lineWidth = s.strokeWidth;
        ctx.stroke();
      }
    }
  } else if (el.kind === 'image') {
    const img = o.imgs.get(el.id);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, -el.w / 2, -el.h / 2, el.w, el.h);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.15)';
      ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
    }
  }
  ctx.restore();
}

function drawSelection(ctx: CanvasRenderingContext2D, el: El, o: SceneOpts): void {
  const u = o.ui || 1;
  ctx.save();
  ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
  ctx.rotate((el.rot * Math.PI) / 180);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 2 / u;
  ctx.strokeRect(-el.w / 2, -el.h / 2, el.w, el.h);
  const hs = 10 / u;
  const corners: [number, number][] = [
    [-el.w / 2, -el.h / 2],
    [el.w / 2, -el.h / 2],
    [-el.w / 2, el.h / 2],
    [el.w / 2, el.h / 2],
  ];
  for (const [hx, hy] of corners) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2 / u;
    ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
    ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
  }
  // دستهٔ چرخش
  const rx = 0;
  const ry = -el.h / 2 - 26 / u;
  ctx.beginPath();
  ctx.moveTo(0, -el.h / 2);
  ctx.lineTo(rx, ry);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 2 / u;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rx, ry, 7 / u, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawScene(ctx: CanvasRenderingContext2D, d: Design, o: SceneOpts): void {
  ctx.save();
  ctx.scale(o.k, o.k);
  drawBg(ctx, d, o);
  for (const el of d.els) drawEl(ctx, el, o);
  if (o.sel) {
    const el = d.els.find((e) => e.id === o.sel);
    if (el && el.visible) drawSelection(ctx, el, o);
  }
  ctx.restore();
}

/* ───────── صفحهٔ ویرایشگر ───────── */
type SecKey = 'templates' | 'text' | 'shapes' | 'images' | 'bg' | 'layers' | 'props';
const SAVE_KEY = 'jahangiri.design';

const CHIP_OFF = 'rounded-lg px-3 py-2 text-sm bg-white/15 text-white/90 hover:bg-white/25 transition-colors';
const CHIP_ON = 'rounded-lg px-3 py-2 text-sm bg-lilac-500 text-white transition-colors';
const ICON_BTN = 'w-7 h-7 shrink-0 grid place-items-center rounded-md bg-white/15 text-white/85 hover:bg-white/25 transition-colors disabled:opacity-40 disabled:hover:bg-white/15';

function loadInitial(): Design {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw) as Design;
      if (d && typeof d.w === 'number' && typeof d.h === 'number' && d.bg && Array.isArray(d.els)) return d;
    }
  } catch {
    /* نسخهٔ خراب — طرح خالی */
  }
  return blankDesign();
}

export default function DesignStudioPage({ onMenu }: { onMenu: () => void }) {
  const [design, setDesignState] = useState<Design>(() => loadInitial());
  const designRef = useRef(design);
  const [selId, setSelId] = useState<string | null>(null);
  const selRef = useRef<string | null>(null);
  const [sec, setSec] = useState<SecKey>('templates');
  const secRef = useRef<SecKey>('templates');
  secRef.current = sec;
  const prevSecRef = useRef<SecKey>('templates');
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [saveSt, setSaveSt] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const lastPushT = useRef(0);
  const scaleRef = useRef(0.5);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);
  const imgsRef = useRef(new Map<string, HTMLImageElement>());
  const bgImgRef = useRef<{ src: string; img: HTMLImageElement } | null>(null);
  const measRef = useRef(new Map<string, { key: string; m: Meas }>());
  const dragRef = useRef<{
    mode: 'move' | 'resize' | 'rotate';
    id: string;
    pre: string;
    p0: { x: number; y: number };
    el0: El;
    corner?: { fx: 0 | 1; fy: 0 | 1 };
  } | null>(null);
  const saveTimer = useRef(0);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const toastTimer = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  /* ── ذخیرهٔ خودکار ── */
  const scheduleSave = useCallback(() => {
    setSaveSt('saving');
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(designRef.current));
        setSaveSt('saved');
      } catch {
        setSaveSt('error');
      }
    }, 700);
  }, []);

  /* ── تاریخچه ── */
  const pushHistory = useCallback((force = false) => {
    const now = Date.now();
    if (force || now - lastPushT.current > 700) {
      undoStack.current.push(JSON.stringify(designRef.current));
      if (undoStack.current.length > 60) undoStack.current.shift();
      redoStack.current = [];
      setCanUndo(true);
      setCanRedo(false);
    }
    lastPushT.current = now;
  }, []);

  const pushPre = useCallback((json: string) => {
    undoStack.current.push(json);
    if (undoStack.current.length > 60) undoStack.current.shift();
    redoStack.current = [];
    lastPushT.current = Date.now();
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const ensureImgs = useCallback((d: Design) => {
    for (const el of d.els) {
      if (el.kind === 'image' && !imgsRef.current.has(el.id)) {
        const img = new Image();
        img.onload = () => requestRender();
        img.src = el.src;
        imgsRef.current.set(el.id, img);
      }
    }
    if (d.bg.type === 'image' && bgImgRef.current?.src !== d.bg.src) {
      const img = new Image();
      img.onload = () => requestRender();
      img.src = d.bg.src;
      bgImgRef.current = { src: d.bg.src, img };
    }
    // پاک‌سازی کش‌های بی‌استفاده
    const alive = new Set(d.els.filter((e) => e.kind === 'image').map((e) => e.id));
    for (const key of imgsRef.current.keys()) if (!alive.has(key)) imgsRef.current.delete(key);
  }, []);

  /* ── رندر ── */
  const renderNow = useCallback(() => {
    const cv = canvasRef.current;
    const d = designRef.current;
    if (!cv || !d) return;
    const scale = scaleRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.max(1, Math.round(d.w * scale * dpr));
    const bh = Math.max(1, Math.round(d.h * scale * dpr));
    if (cv.width !== bw) cv.width = bw;
    if (cv.height !== bh) cv.height = bh;
    cv.style.width = `${d.w * scale}px`;
    cv.style.height = `${d.h * scale}px`;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    drawScene(ctx, d, {
      sel: selRef.current,
      imgs: imgsRef.current,
      bgImg: bgImgRef.current,
      meas: measRef.current,
      k: scale * dpr,
      ui: scale,
    });
  }, []);

  const requestRender = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      renderNow();
    });
  }, [renderNow]);

  const select = useCallback(
    (id: string | null, stick = false) => {
      if (id && id !== selRef.current) {
        if (!stick && secRef.current !== 'props') {
          prevSecRef.current = secRef.current;
          secRef.current = 'props';
          setSec('props');
        }
      } else if (!id && secRef.current === 'props') {
        secRef.current = prevSecRef.current;
        setSec(prevSecRef.current);
      }
      selRef.current = id;
      setSelId(id);
      requestRender();
    },
    [requestRender],
  );

  const computeFit = useCallback(() => {
    const st = stageRef.current;
    const d = designRef.current;
    if (!st || !d) return;
    const r = st.getBoundingClientRect();
    const f = Math.min((r.width - 56) / d.w, (r.height - 56) / d.h, 1);
    scaleRef.current = Math.max(0.03, f) * zoomRef.current;
  }, []);

  const refreshView = useCallback(() => {
    computeFit();
    requestRender();
  }, [computeFit, requestRender]);

  const loadJson = useCallback(
    (json: string) => {
      try {
        const d = JSON.parse(json) as Design;
        designRef.current = d;
        setDesignState(d);
        ensureImgs(d);
        if (selRef.current && !d.els.some((e) => e.id === selRef.current)) select(null);
        refreshView();
        scheduleSave();
      } catch {
        /* نادیده */
      }
    },
    [ensureImgs, refreshView, scheduleSave, select],
  );

  const undo = useCallback(() => {
    const s = undoStack.current;
    if (!s.length) return;
    redoStack.current.push(JSON.stringify(designRef.current));
    const prev = s.pop()!;
    setCanUndo(s.length > 0);
    setCanRedo(true);
    lastPushT.current = 0;
    loadJson(prev);
    showToast('بازگردانی شد ↶');
  }, [loadJson, showToast]);

  const redo = useCallback(() => {
    const s = redoStack.current;
    if (!s.length) return;
    undoStack.current.push(JSON.stringify(designRef.current));
    const next = s.pop()!;
    setCanRedo(s.length > 0);
    setCanUndo(true);
    lastPushT.current = 0;
    loadJson(next);
    showToast('دوباره اعمال شد ↷');
  }, [loadJson, showToast]);

  const commit = useCallback(
    (mut: (d: Design) => void, force = false) => {
      pushHistory(force);
      mut(designRef.current);
      setDesignState({ ...designRef.current });
      ensureImgs(designRef.current);
      requestRender();
      scheduleSave();
    },
    [ensureImgs, pushHistory, requestRender, scheduleSave],
  );

  /* ── هندلرهای اشاره روی بوم ── */
  const toDesign = (e: React.PointerEvent): { x: number; y: number } => {
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scaleRef.current, y: (e.clientY - r.top) / scaleRef.current };
  };

  const localPt = (el: El, p: { x: number; y: number }): { x: number; y: number } => {
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    const a = (-el.rot * Math.PI) / 180;
    const dx = p.x - cx;
    const dy = p.y - cy;
    return { x: dx * Math.cos(a) - dy * Math.sin(a) + el.w / 2, y: dx * Math.sin(a) + dy * Math.cos(a) + el.h / 2 };
  };

  const handleAt = (el: El, p: { x: number; y: number }): 'rotate' | { fx: 0 | 1; fy: 0 | 1 } | null => {
    const u = scaleRef.current || 1;
    const loc = localPt(el, p);
    const ry = -el.h / 2 - 26 / u;
    if (Math.hypot(loc.x - el.w / 2, loc.y - ry) <= 16 / u) return 'rotate';
    const t = 14 / u;
    const cs: { fx: 0 | 1; fy: 0 | 1 }[] = [
      { fx: 1, fy: 0 },
      { fx: 0, fy: 0 },
      { fx: 1, fy: 1 },
      { fx: 0, fy: 1 },
    ];
    for (const c of cs) {
      const hx = c.fx ? el.w : 0;
      const hy = c.fy ? el.h : 0;
      if (Math.abs(loc.x - hx) <= t && Math.abs(loc.y - hy) <= t) return c;
    }
    return null;
  };

  const hitElement = (p: { x: number; y: number }): El | null => {
    const d = designRef.current;
    for (let i = d.els.length - 1; i >= 0; i--) {
      const el = d.els[i];
      if (!el.visible) continue;
      const loc = localPt(el, p);
      if (loc.x >= -2 && loc.x <= el.w + 2 && loc.y >= -2 && loc.y <= el.h + 2) return el;
    }
    return null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const d = designRef.current;
    const p = toDesign(e);
    const pre = JSON.stringify(d);
    const selEl = selRef.current ? d.els.find((x) => x.id === selRef.current) ?? null : null;
    if (selEl && selEl.visible) {
      const h = handleAt(selEl, p);
      if (h === 'rotate') {
        dragRef.current = { mode: 'rotate', id: selEl.id, pre, p0: p, el0: JSON.parse(JSON.stringify(selEl)) };
        (e.target as Element).setPointerCapture(e.pointerId);
        return;
      }
      if (h) {
        dragRef.current = { mode: 'resize', id: selEl.id, pre, p0: p, el0: JSON.parse(JSON.stringify(selEl)), corner: h };
        (e.target as Element).setPointerCapture(e.pointerId);
        return;
      }
    }
    const hit = hitElement(p);
    if (hit) {
      if (hit.id !== selRef.current) select(hit.id);
      dragRef.current = { mode: 'move', id: hit.id, pre, p0: p, el0: JSON.parse(JSON.stringify(hit)) };
      (e.target as Element).setPointerCapture(e.pointerId);
      return;
    }
    if (selRef.current) select(null);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const st = dragRef.current;
    const cv = canvasRef.current;
    if (!st) {
      // نشانگر
      if (cv) {
        const p = toDesign(e);
        const selEl = selRef.current ? designRef.current.els.find((x) => x.id === selRef.current) ?? null : null;
        if (selEl) {
          const h = handleAt(selEl, p);
          cv.style.cursor = h === 'rotate' ? 'grab' : h ? 'nwse-resize' : 'move';
        } else {
          cv.style.cursor = hitElement(p) ? 'move' : 'default';
        }
      }
      return;
    }
    const d = designRef.current;
    const el = d.els.find((x) => x.id === st.id);
    if (!el) return;
    const p = toDesign(e);
    if (st.mode === 'move') {
      el.x = Math.round(st.el0.x + (p.x - st.p0.x));
      el.y = Math.round(st.el0.y + (p.y - st.p0.y));
    } else if (st.mode === 'rotate') {
      const cx = st.el0.x + st.el0.w / 2;
      const cy = st.el0.y + st.el0.h / 2;
      let ang = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      if (e.shiftKey) ang = Math.round(ang / 15) * 15;
      el.rot = Math.round(((ang % 360) + 360) % 360);
    } else if (st.mode === 'resize' && st.corner) {
      const { fx, fy } = st.corner;
      const e0 = st.el0;
      const cx0 = e0.x + e0.w / 2;
      const cy0 = e0.y + e0.h / 2;
      const a = (e0.rot * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const flx = (0.5 - fx) * e0.w;
      const fly = (0.5 - fy) * e0.h;
      const Fx = cx0 + flx * ca - fly * sa;
      const Fy = cy0 + flx * sa + fly * ca;
      const dx = p.x - Fx;
      const dy = p.y - Fy;
      const qx = dx * ca + dy * sa;
      const qy = -dx * sa + dy * ca;
      let wN = (fx === 1 ? qx : -qx) || e0.w;
      let hN = (fy === 1 ? qy : -qy) || e0.h;
      if (el.kind === 'text' && e0.kind === 'text') {
        const s = Math.max(0.05, Math.min(24, ((wN / e0.w) + (hN / e0.h)) / 2));
        el.w = Math.max(40, Math.round(e0.w * s));
        el.size = Math.max(6, Math.round(e0.size * s));
        const m = measureText(el, measRef.current);
        el.h = m.h;
      } else if (e0.kind === 'image') {
        const s = Math.max(0.05, Math.min(24, ((wN / e0.w) + (hN / e0.h)) / 2));
        el.w = Math.max(24, Math.round(e0.w * s));
        el.h = Math.max(24, Math.round(e0.h * s));
      } else {
        wN = Math.max(12, wN);
        hN = Math.max(4, hN);
        el.w = Math.round(wN);
        el.h = Math.round(hN);
        if ((el as ShapeEl).shape === 'line') (el as ShapeEl).strokeWidth = Math.max(1, Math.round(hN));
      }
      const nfx = (0.5 - fx) * el.w;
      const nfy = (0.5 - fy) * el.h;
      const cxN = Fx - (nfx * ca - nfy * sa);
      const cyN = Fy - (nfx * sa + nfy * ca);
      el.x = Math.round(cxN - el.w / 2);
      el.y = Math.round(cyN - el.h / 2);
    }
    requestRender();
  };

  const onPointerUp = () => {
    const st = dragRef.current;
    if (!st) return;
    dragRef.current = null;
    const now = JSON.stringify(designRef.current);
    if (now !== st.pre) {
      pushPre(st.pre);
      setDesignState({ ...designRef.current });
      scheduleSave();
    }
    requestRender();
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const p = { x: (e.clientX - (canvasRef.current as HTMLCanvasElement).getBoundingClientRect().left) / scaleRef.current, y: (e.clientY - (canvasRef.current as HTMLCanvasElement).getBoundingClientRect().top) / scaleRef.current };
    const hit = hitElement(p);
    if (hit && hit.kind === 'text') {
      select(hit.id);
      window.setTimeout(() => textRef.current?.focus(), 60);
    }
  };

  /* ── عملیات عنصر ── */
  const selectedEl = design.els.find((e) => e.id === selId) ?? null;

  const addText = (preset: 'title' | 'body' | 'sub' | 'note') => {
    const sizes = { title: 88, body: 52, sub: 36, note: 26 };
    const texts = { title: 'تیتر جدید', body: 'متن اصلی طرح شما', sub: 'زیرنویس کوتاه', note: 'یادداشت کوچک' };
    const id = nid();
    commit((d) => {
      const w = Math.min(d.w - 100, 780);
      const el: TextEl = {
        id,
        kind: 'text',
        x: Math.round((d.w - w) / 2),
        y: Math.round(d.h / 2 - sizes[preset]),
        w,
        h: sizes[preset] * 1.4,
        rot: 0,
        opacity: 1,
        visible: true,
        text: texts[preset],
        font: 'vazir',
        size: sizes[preset],
        color: '#1f2937',
        bold: preset === 'title',
        italic: false,
        align: 'center',
        shadow: false,
        shadowColor: 'rgba(0,0,0,0.45)',
      };
      d.els.push(el);
    });
    select(id);
    showToast('متن اضافه شد ✓');
  };

  const SHAPE_DEFAULTS: Record<ShapeKind, { w: number; h: number }> = {
    rect: { w: 420, h: 280 },
    ellipse: { w: 320, h: 320 },
    triangle: { w: 340, h: 300 },
    star: { w: 280, h: 280 },
    line: { w: 420, h: 8 },
  };
  const SHAPE_PALETTE = ['#a78bfa', '#2dd4bf', '#fb7185', '#fbbf24', '#38bdf8', '#f472b6'];

  const addShape = (kind: ShapeKind) => {
    const id = nid();
    commit((d) => {
      const def = SHAPE_DEFAULTS[kind];
      const color = SHAPE_PALETTE[d.els.length % SHAPE_PALETTE.length];
      const el: ShapeEl = {
        id,
        kind: 'shape',
        shape: kind,
        x: Math.round((d.w - def.w) / 2),
        y: Math.round((d.h - def.h) / 2),
        w: def.w,
        h: def.h,
        rot: 0,
        opacity: 1,
        visible: true,
        fill: color,
        stroke: kind === 'line' ? color : 'rgba(0,0,0,0)',
        strokeWidth: kind === 'line' ? 8 : 0,
        radius: 0,
      };
      d.els.push(el);
    });
    select(id);
    showToast(`${SHAPE_LABEL[kind]} اضافه شد ✓`);
  };

  const addEmoji = (ch: string) => {
    const id = nid();
    commit((d) => {
      const size = 140;
      const w = 320;
      const el: TextEl = {
        id,
        kind: 'text',
        x: Math.round((d.w - w) / 2),
        y: Math.round(d.h / 2 - size),
        w,
        h: size * 1.4,
        rot: 0,
        opacity: 1,
        visible: true,
        text: ch,
        font: 'vazir',
        size,
        color: '#111827',
        bold: false,
        italic: false,
        align: 'center',
        shadow: false,
        shadowColor: 'rgba(0,0,0,0.45)',
      };
      d.els.push(el);
    });
    select(id);
    showToast('برچسب اضافه شد ✓');
  };

  const pickImage = (file: File) => {
    const rd = new FileReader();
    rd.onload = () => {
      const src = String(rd.result);
      const id = nid();
      const img = new Image();
      img.onload = () => {
        imgsRef.current.set(id, img);
        commit((d) => {
          const maxW = d.w * 0.7;
          const maxH = d.h * 0.7;
          const s = Math.min(maxW / img.width, maxH / img.height, 1);
          const w = Math.max(40, Math.round(img.width * s));
          const h = Math.max(40, Math.round(img.height * s));
          d.els.push({
            id,
            kind: 'image',
            x: Math.round((d.w - w) / 2),
            y: Math.round((d.h - h) / 2),
            w,
            h,
            rot: 0,
            opacity: 1,
            visible: true,
            src,
          });
        });
        select(id);
        showToast('تصویر اضافه شد ✓');
      };
      img.src = src;
    };
    rd.readAsDataURL(file);
  };

  const pickBgImage = (file: File) => {
    const rd = new FileReader();
    rd.onload = () => {
      const src = String(rd.result);
      const img = new Image();
      img.onload = () => {
        bgImgRef.current = { src, img };
        commit((d) => {
          d.bg = { type: 'image', src };
        });
        showToast('پس‌زمینه عوض شد ✓');
      };
      img.src = src;
    };
    rd.readAsDataURL(file);
  };

  const loadTemplate = (t: TemplateDef) => {
    pushHistory(true);
    const nd: Design = {
      w: t.w,
      h: t.h,
      bg: JSON.parse(JSON.stringify(t.bg)) as Bg,
      els: JSON.parse(JSON.stringify(t.els)) as El[],
    };
    designRef.current = nd;
    setDesignState(nd);
    select(null);
    ensureImgs(nd);
    refreshView();
    scheduleSave();
    showToast(`قالب «${t.name}» بارگذاری شد ✓`);
  };

  const deleteSel = () => {
    if (!selRef.current) return;
    const id = selRef.current;
    commit((d) => {
      d.els = d.els.filter((e) => e.id !== id);
    }, true);
    select(null);
    showToast('حذف شد');
  };

  const duplicateSel = () => {
    const src = selRef.current ? designRef.current.els.find((e) => e.id === selRef.current) : null;
    if (!src) return;
    const id = nid();
    commit((d) => {
      const i = d.els.findIndex((e) => e.id === src.id);
      const copy = JSON.parse(JSON.stringify(src)) as El;
      copy.id = id;
      copy.x += 30;
      copy.y += 30;
      d.els.splice(i + 1, 0, copy);
    }, true);
    if (src.kind === 'image') {
      const img = imgsRef.current.get(src.id);
      if (img) imgsRef.current.set(id, img);
    }
    select(id, true);
    showToast('کپی شد ✓');
  };

  const moveLayer = (dir: 1 | -1) => {
    if (!selRef.current) return;
    const id = selRef.current;
    commit((d) => {
      const i = d.els.findIndex((e) => e.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.els.length) return;
      const [it] = d.els.splice(i, 1);
      d.els.splice(j, 0, it);
    }, true);
  };

  const exportImg = (type: 'png' | 'jpg') => {
    const d = designRef.current;
    const cv = document.createElement('canvas');
    cv.width = d.w;
    cv.height = d.h;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    if (type === 'jpg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, d.w, d.h);
    }
    drawScene(ctx, d, { sel: null, imgs: imgsRef.current, bgImg: bgImgRef.current, meas: measRef.current, k: 1, ui: 1 });
    cv.toBlob(
      (blob) => {
        if (!blob) return;
        downloadBlob(blob, `jahangiri-design-${Date.now()}.${type}`);
        showToast(`تصویر ${type.toUpperCase()} ذخیره شد ✓`);
      },
      type === 'png' ? 'image/png' : 'image/jpeg',
      0.93,
    );
  };

  /* ── افکت‌ها ── */
  useEffect(() => {
    ensureImgs(designRef.current);
    refreshView();
    const st = stageRef.current;
    if (!st) return;
    const ro = new ResizeObserver(() => refreshView());
    ro.observe(st);
    try {
      if (localStorage.getItem(SAVE_KEY)) showToast('آخرین طرح شما بازیابی شد ✓');
    } catch {
      /* مهم نیست */
    }
    return () => ro.disconnect();
  }, [ensureImgs, refreshView, showToast]);

  useEffect(() => {
    zoomRef.current = zoom;
    refreshView();
  }, [zoom, refreshView]);

  useEffect(() => {
    refreshView();
  }, [design.w, design.h, refreshView]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const d = designRef.current;
      const k = ev.key.toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && k === 'z' && !ev.shiftKey) {
        ev.preventDefault();
        undo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && (k === 'y' || (k === 'z' && ev.shiftKey))) {
        ev.preventDefault();
        redo();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && k === 'd') {
        ev.preventDefault();
        duplicateSel();
        return;
      }
      if (ev.key === 'Escape') {
        select(null);
        return;
      }
      const el = selRef.current ? d.els.find((x) => x.id === selRef.current) : null;
      if (!el) return;
      if (ev.key === 'Delete' || ev.key === 'Backspace') {
        ev.preventDefault();
        deleteSel();
        return;
      }
      const step = ev.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (ev.key === 'ArrowLeft') dx = -step;
      else if (ev.key === 'ArrowRight') dx = step;
      else if (ev.key === 'ArrowUp') dy = -step;
      else if (ev.key === 'ArrowDown') dy = step;
      if (dx || dy) {
        ev.preventDefault();
        pushHistory();
        el.x += dx;
        el.y += dy;
        setDesignState({ ...d });
        requestRender();
        scheduleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duplicateSel, pushHistory, redo, requestRender, scheduleSave, select, undo]);

  /* ── کمکی‌های UI ── */
  const updEl = (mut: (e: El) => void, force = false) => {
    if (!selRef.current) return;
    const id = selRef.current;
    commit((d) => {
      const el = d.els.find((x) => x.id === id);
      if (el) mut(el);
    }, force);
  };

  const bgThumb = (bg: Bg): string => {
    if (bg.type === 'solid') return bg.color;
    if (bg.type === 'gradient') return `linear-gradient(${bg.angle}deg, ${bg.c1}, ${bg.c2})`;
    return '#334155';
  };

  const secTitles: Record<SecKey, string> = {
    templates: 'قالب‌های آماده',
    text: 'متن',
    shapes: 'شکل‌ها و برچسب‌ها',
    images: 'تصاویر',
    bg: 'پس‌زمینه',
    layers: 'لایه‌ها',
    props: 'ویژگی‌ها',
  };

  const railItems: { key: SecKey; icon: typeof Type; label: string }[] = [
    { key: 'templates', icon: LayoutTemplate, label: 'قالب' },
    { key: 'text', icon: Type, label: 'متن' },
    { key: 'shapes', icon: Shapes, label: 'شکل' },
    { key: 'images', icon: ImageIcon, label: 'تصویر' },
    { key: 'bg', icon: Palette, label: 'پس‌زمینه' },
    { key: 'layers', icon: Layers, label: 'لایه' },
    { key: 'props', icon: SlidersHorizontal, label: 'ویژگی' },
  ];

  const goSec = (k: SecKey) => {
    if (k !== 'props') prevSecRef.current = k;
    secRef.current = k;
    setSec(k);
  };

  const sizeValue = SIZE_PRESETS.find((p) => p.w === design.w && p.h === design.h)
    ? `${design.w}x${design.h}`
    : 'custom';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-950 text-white lg:overflow-hidden">
      {/* ── نوار بالا ── */}
      <header className="shrink-0 border-b border-white/10 bg-slate-900/80 backdrop-blur px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
        <button onClick={onMenu} className="flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 px-3 py-2 text-sm transition-colors" title="بازگشت به منو">
          <ArrowLeft className="w-4 h-4" />
          منو
        </button>
        <div className="flex items-center gap-2 mr-1">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-rose-500 grid place-items-center shadow-lg shadow-rose-500/25">
            <PenTool className="text-white" style={{ width: 18, height: 18 }} />
          </span>
          <div className="leading-tight">
            <div className="font-black text-sm sm:text-base">کانوا نسخهٔ ایرانی</div>
            <div className="text-[10px] text-white/50 hidden sm:block">طراحی حرفه‌ای — جهانگیری</div>
          </div>
        </div>

        <div className="h-6 w-px bg-white/10 hidden sm:block" />

        <div className="flex items-center gap-1.5">
          <button onClick={undo} disabled={!canUndo} className={CHIP_OFF + ' px-2.5 py-2'} title="بازگردانی (Ctrl+Z)">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={redo} disabled={!canRedo} className={CHIP_OFF + ' px-2.5 py-2'} title="دوباره (Ctrl+Shift+Z)">
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))} className={CHIP_OFF + ' px-2.5 py-2'} title="کوچک‌نمایی">
            <Minus className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom(1)} className={CHIP_OFF + ' px-2 text-xs font-black min-w-14 text-center'} title="نمایش اندازهٔ واقعی">
            {Math.round(zoom * 100)}٪
          </button>
          <button onClick={() => setZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))} className={CHIP_OFF + ' px-2.5 py-2'} title="بزرگ‌نمایی">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <select
          value={sizeValue}
          onChange={(e) => {
            const p = SIZE_PRESETS.find((x) => `${x.w}x${x.h}` === e.target.value);
            if (!p) return;
            commit((d) => {
              d.w = p.w;
              d.h = p.h;
            }, true);
            refreshView();
            showToast(`اندازه: ${p.label}`);
          }}
          className="bg-white/15 border border-white/15 rounded-lg px-2.5 py-2 text-xs sm:text-sm text-white/90 hover:bg-white/25 transition-colors cursor-pointer max-w-56"
          title="اندازهٔ طرح"
        >
          {SIZE_PRESETS.map((p) => (
            <option key={p.label} value={`${p.w}x${p.h}`} className="text-slate-900">
              {p.label}
            </option>
          ))}
          {sizeValue === 'custom' && (
            <option value="custom" className="text-slate-900">
              اندازهٔ سفارشی — {design.w}×{design.h}
            </option>
          )}
        </select>

        <div className="flex-1" />

        <span className="text-[11px] text-white/50 hidden md:inline">
          {saveSt === 'saving' ? 'در حال ذخیره…' : saveSt === 'saved' ? 'ذخیره شد ✓' : saveSt === 'error' ? 'ذخیره نشد (حجم زیاد)' : ''}
        </span>
        <button
          onClick={() => exportImg('png')}
          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-500 text-white font-black px-3.5 py-2 text-sm hover:brightness-110 active:scale-[.97] transition-all shadow-lg shadow-emerald-500/25"
          title="خروجی PNG با کیفیت کامل"
        >
          <Download className="w-4 h-4" />
          PNG
        </button>
        <button
          onClick={() => exportImg('jpg')}
          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 text-white font-black px-3.5 py-2 text-sm hover:brightness-110 active:scale-[.97] transition-all shadow-lg shadow-orange-500/25"
          title="خروجی JPG"
        >
          <Download className="w-4 h-4" />
          JPG
        </button>
      </header>

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
        {/* ── ریل ابزار ── */}
        <nav className="shrink-0 flex lg:flex-col overflow-x-auto lg:w-16 border-b lg:border-b-0 lg:border-r border-white/10 bg-slate-900/60">
          {railItems.map((r) => {
            const Icon = r.icon;
            const active = sec === r.key;
            return (
              <button
                key={r.key}
                onClick={() => goSec(r.key)}
                className={`flex flex-col items-center gap-0.5 px-3 lg:px-0 py-2.5 lg:py-3 min-w-16 lg:min-w-0 text-[10px] lg:text-[10px] transition-colors ${
                  active ? 'bg-lilac-500 text-white' : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`}
                title={secTitles[r.key]}
              >
                <Icon className="w-5 h-5" />
                {r.label}
              </button>
            );
          })}
        </nav>

        {/* ── پنل کناری ── */}
        <aside className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-r border-white/10 bg-slate-900/70 overflow-y-auto max-h-[46vh] lg:max-h-none">
          <div className="p-4">
            <h2 className="font-black text-base mb-3 flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full bg-gradient-to-b from-orange-400 to-rose-500" />
              {secTitles[sec]}
            </h2>

            {/* قالب‌ها */}
            {sec === 'templates' && (
              <div className="grid grid-cols-2 gap-2.5">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => loadTemplate(t)}
                    className="group rounded-xl overflow-hidden border border-white/15 bg-white/10 hover:border-orange-400/70 hover:bg-white/15 transition-all text-right"
                  >
                    <div className="h-16 sm:h-20 w-full" style={{ background: bgThumb(t.bg) }} />
                    <div className="px-2 py-1.5">
                      <div className="text-xs font-black group-hover:text-orange-300 transition-colors">{t.name}</div>
                      <div className="text-[10px] text-white/50">
                        {t.w}×{t.h}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* متن */}
            {sec === 'text' && (
              <div className="space-y-2.5">
                <button onClick={() => addText('title')} className="w-full text-right rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 transition-colors">
                  <div className="text-xl font-black">تیتر اصلی</div>
                  <div className="text-[11px] text-white/50">بزرگ و پررنگ برای تیتر طرح</div>
                </button>
                <button onClick={() => addText('body')} className="w-full text-right rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 transition-colors">
                  <div className="text-base font-bold">متن اصلی</div>
                  <div className="text-[11px] text-white/50">متن سطر برای توضیحات</div>
                </button>
                <button onClick={() => addText('sub')} className="w-full text-right rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 transition-colors">
                  <div className="text-sm font-bold text-white/85">زیرنویس</div>
                  <div className="text-[11px] text-white/50">متن کمکی کوچک‌تر</div>
                </button>
                <button onClick={() => addText('note')} className="w-full text-right rounded-xl bg-white/15 hover:bg-white/25 px-4 py-3 transition-colors">
                  <div className="text-xs text-white/85">یادداشت</div>
                  <div className="text-[11px] text-white/50">متن ریز حاشیه‌ای</div>
                </button>
                <p className="text-[11px] text-white/45 leading-6 pt-1">
                  💡 بعد از افزودن، متن را روی بوم بکشید و جابه‌جا کنید. دوبار کلیک روی متن = ویرایش سریع.
                </p>
              </div>
            )}

            {/* شکل‌ها */}
            {sec === 'shapes' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      ['rect', 'مستطیل'],
                      ['ellipse', 'دایره'],
                      ['triangle', 'مثلث'],
                      ['star', 'ستاره'],
                      ['line', 'خط'],
                    ] as [ShapeKind, string][]
                  ).map(([k, label]) => (
                    <button key={k} onClick={() => addShape(k)} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-2 py-3 transition-colors" title={`افزودن ${label}`}>
                      <svg viewBox="0 0 40 40" className="w-8 h-8">
                        {k === 'rect' && <rect x="5" y="10" width="30" height="20" rx="3" fill="#a78bfa" />}
                        {k === 'ellipse' && <ellipse cx="20" cy="20" rx="14" ry="14" fill="#2dd4bf" />}
                        {k === 'triangle' && <polygon points="20,6 35,32 5,32" fill="#fb7185" />}
                        {k === 'star' && (
                          <polygon
                            points="20,4 24.5,15 36,15.5 27,23 30,34.5 20,28 10,34.5 13,23 4,15.5 15.5,15"
                            fill="#fbbf24"
                          />
                        )}
                        {k === 'line' && <line x1="4" y1="20" x2="36" y2="20" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />}
                      </svg>
                      <span className="text-[11px]">{label}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="text-xs font-black text-white/70 mb-2">برچسب‌های شکلکی 🎉</div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {['🎉', '✨', '🔥', '💯', '❤️', '🎓', '📚', '⭐', '🌸', '🎯', '👑', '👍', '📝', '🔔', '🚀', '🌈', '💡', '🏆'].map((c) => (
                      <button key={c} onClick={() => addEmoji(c)} className="text-xl h-10 rounded-lg bg-white/10 hover:bg-white/25 transition-colors" title={`افزودن ${c}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* تصاویر */}
            {sec === 'images' && (
              <div className="space-y-3">
                <label className="block rounded-xl border-2 border-dashed border-white/25 hover:border-orange-400/70 bg-white/5 hover:bg-white/10 transition-all cursor-pointer p-6 text-center">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) pickImage(f);
                      e.target.value = '';
                    }}
                  />
                  <ImageIcon className="w-8 h-8 mx-auto mb-2 text-orange-300" />
                  <div className="text-sm font-black">افزودن تصویر از دستگاه</div>
                  <div className="text-[11px] text-white/50 mt-1">عکس، لوگو یا طرح خودتان — فقط روی همین دستگاه می‌ماند</div>
                </label>
                <p className="text-[11px] text-white/45 leading-6">
                  💡 تصویر وسط بوم قرار می‌گیرد؛ با کشیدن گوشه‌ها اندازه‌اش را تنظیم کنید.
                </p>
              </div>
            )}

            {/* پس‌زمینه */}
            {sec === 'bg' && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-black text-white/70 mb-2">رنگ‌های ساده</div>
                  <div className="grid grid-cols-6 gap-2">
                    {['#ffffff', '#0f172a', '#111827', '#e11d48', '#1d4ed8', '#059669', '#fbbf24', '#a78bfa', '#ec4899', '#0ea5e9', '#f97316', '#334155'].map((c) => (
                      <button
                        key={c}
                        onClick={() =>
                          commit((d) => {
                            d.bg = { type: 'solid', color: c };
                          })
                        }
                        className={`h-9 rounded-lg border-2 transition-transform hover:scale-110 ${design.bg.type === 'solid' && design.bg.color === c ? 'border-lilac-400 ring-2 ring-lilac-400/50' : 'border-white/25'}`}
                        style={{ background: c }}
                        title={c}
                      />
                    ))}
                  </div>
                  <label className="flex items-center gap-2 mt-3 text-xs text-white/70">
                    رنگ دلخواه:
                    <input
                      type="color"
                      value={design.bg.type === 'solid' ? design.bg.color : '#6366f1'}
                      onPointerDown={() => pushHistory()}
                      onChange={(e) =>
                        commit((d) => {
                          d.bg = { type: 'solid', color: e.target.value };
                        })
                      }
                      className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                    />
                  </label>
                </div>

                <div>
                  <div className="text-xs font-black text-white/70 mb-2">گرادیان‌های زیبا</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['#a78bfa', '#f0abfc', 150],
                        ['#f97316', '#db2777', 135],
                        ['#0ea5e9', '#22d3ee', 160],
                        ['#059669', '#a3e635', 120],
                        ['#0f172a', '#475569', 180],
                        ['#fbbf24', '#f43f5e', 135],
                      ] as [string, string, number][]
                    ).map(([c1, c2, angle]) => (
                      <button
                        key={c1 + c2}
                        onClick={() =>
                          commit((d) => {
                            d.bg = { type: 'gradient', c1, c2, angle };
                          })
                        }
                        className="h-12 rounded-lg border-2 hover:scale-105 transition-transform"
                        style={{ background: `linear-gradient(${angle}deg, ${c1}, ${c2})`, borderColor: 'rgba(255,255,255,.25)' }}
                        title={`گرادیان ${c1}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <label className="flex items-center gap-1.5 text-[11px] text-white/70">
                      از
                      <input
                        type="color"
                        value={design.bg.type === 'gradient' ? design.bg.c1 : '#8b5cf6'}
                        onPointerDown={() => pushHistory()}
                        onChange={(e) =>
                          commit((d) => {
                            const cur = d.bg.type === 'gradient' ? d.bg : { c1: '#8b5cf6', c2: '#ec4899', angle: 135 };
                            d.bg = { type: 'gradient', c1: e.target.value, c2: cur.c2, angle: cur.angle };
                          })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-white/70">
                      تا
                      <input
                        type="color"
                        value={design.bg.type === 'gradient' ? design.bg.c2 : '#ec4899'}
                        onPointerDown={() => pushHistory()}
                        onChange={(e) =>
                          commit((d) => {
                            const cur = d.bg.type === 'gradient' ? d.bg : { c1: '#8b5cf6', c2: '#ec4899', angle: 135 };
                            d.bg = { type: 'gradient', c1: cur.c1, c2: e.target.value, angle: cur.angle };
                          })
                        }
                        className="w-8 h-8 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                      />
                    </label>
                    <label className="flex-1 flex items-center gap-1.5 text-[11px] text-white/70">
                      زاویه
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={design.bg.type === 'gradient' ? design.bg.angle : 135}
                        onPointerDown={() => pushHistory()}
                        onChange={(e) =>
                          commit((d) => {
                            const cur = d.bg.type === 'gradient' ? d.bg : { c1: '#8b5cf6', c2: '#ec4899', angle: 135 };
                            d.bg = { type: 'gradient', c1: cur.c1, c2: cur.c2, angle: Number(e.target.value) };
                          })
                        }
                        className="flex-1 accent-lilac-400"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-black text-white/70 mb-2">تصویر پس‌زمینه</div>
                  <div className="flex gap-2">
                    <label className="flex-1 text-center rounded-lg bg-white/15 hover:bg-white/25 px-3 py-2.5 text-sm cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) pickBgImage(f);
                          e.target.value = '';
                        }}
                      />
                      انتخاب تصویر
                    </label>
                    {design.bg.type === 'image' && (
                      <button
                        onClick={() =>
                          commit((d) => {
                            d.bg = { type: 'solid', color: '#ffffff' };
                          })
                        }
                        className="rounded-lg bg-rose-500/80 hover:bg-rose-500 px-3 py-2.5 text-sm transition-colors"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* لایه‌ها */}
            {sec === 'layers' && (
              <div className="space-y-1.5">
                {design.els.length === 0 && <p className="text-xs text-white/45 leading-6">هنوز عنصری ندارید. از بخش‌های متن، شکل یا تصویر اضافه کنید.</p>}
                {[...design.els].reverse().map((el) => {
                  const active = el.id === selId;
                  const label =
                    el.kind === 'text'
                      ? `متن: ${(el.text || '…').slice(0, 16)}`
                      : el.kind === 'shape'
                        ? `شکل: ${SHAPE_LABEL[el.shape]}`
                        : 'تصویر';
                  const idx = design.els.findIndex((x) => x.id === el.id);
                  return (
                    <div
                      key={el.id}
                      className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 border transition-colors cursor-pointer ${
                        active ? 'bg-lilac-500/25 border-lilac-400/70' : 'bg-white/10 border-white/10 hover:bg-white/15'
                      }`}
                      onClick={() => select(el.id, true)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          commit((d) => {
                            const t = d.els.find((x) => x.id === el.id);
                            if (t) t.visible = !t.visible;
                          });
                        }}
                        className="w-6 h-6 shrink-0 grid place-items-center rounded hover:bg-white/20"
                        title={el.visible ? 'پنهان کردن' : 'نمایش'}
                      >
                        {el.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-white/40" />}
                      </button>
                      <span className={`flex-1 text-xs truncate ${el.visible ? '' : 'text-white/40 line-through'}`}>{label}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          select(el.id, true);
                          window.setTimeout(() => moveLayer(1), 0);
                        }}
                        className={ICON_BTN + ' !w-6 !h-6'}
                        title="بردن به جلو"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          select(el.id, true);
                          window.setTimeout(() => moveLayer(-1), 0);
                        }}
                        className={ICON_BTN + ' !w-6 !h-6'}
                        title="بردن به عقب"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          select(el.id, true);
                          window.setTimeout(() => duplicateSel(), 0);
                        }}
                        className={ICON_BTN + ' !w-6 !h-6'}
                        title="کپی"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          select(el.id, true);
                          window.setTimeout(() => deleteSel(), 0);
                        }}
                        className={ICON_BTN + ' !w-6 !h-6 hover:!bg-rose-500/80'}
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ویژگی‌ها */}
            {sec === 'props' && (
              <div className="space-y-4">
                {!selectedEl && (
                  <div className="rounded-xl bg-white/10 border border-white/15 p-4 text-center">
                    <SlidersHorizontal className="w-7 h-7 mx-auto mb-2 text-white/40" />
                    <p className="text-sm font-black">عنصری انتخاب نشده</p>
                    <p className="text-[11px] text-white/50 mt-1 leading-6">روی متن، شکل یا تصویر در بوم کلیک کنید تا ویژگی‌هایش اینجا باز شود.</p>
                    <div className="mt-3 text-[11px] text-white/45 space-y-1 text-right">
                      <div>• اندازهٔ طرح: {design.w}×{design.h}</div>
                      <div>• تعداد لایه‌ها: {design.els.length}</div>
                      <div>• پس‌زمینه: {design.bg.type === 'solid' ? 'رنگ ساده' : design.bg.type === 'gradient' ? 'گرادیان' : 'تصویر'}</div>
                    </div>
                  </div>
                )}

                {selectedEl && (
                  <>
                    <div className="flex gap-1.5 flex-wrap">
                      <button onClick={() => moveLayer(1)} className={CHIP_OFF + ' !px-2.5 !py-1.5 text-xs'}>
                        جلو ↥
                      </button>
                      <button onClick={() => moveLayer(-1)} className={CHIP_OFF + ' !px-2.5 !py-1.5 text-xs'}>
                        عقب ↧
                      </button>
                      <button onClick={duplicateSel} className={CHIP_OFF + ' !px-2.5 !py-1.5 text-xs'}>
                        کپی
                      </button>
                      <button onClick={deleteSel} className="rounded-lg px-2.5 py-1.5 text-xs bg-rose-500/80 hover:bg-rose-500 text-white transition-colors">
                        حذف ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-white/60">
                        موقعیت X
                        <input
                          type="number"
                          value={Math.round(selectedEl.x)}
                          onChange={(e) => updEl((el) => (el.x = Number(e.target.value) || 0))}
                          className="mt-1 w-full bg-white/10 border border-white/15 rounded-md px-2 py-1.5 text-sm text-white"
                        />
                      </label>
                      <label className="text-[11px] text-white/60">
                        موقعیت Y
                        <input
                          type="number"
                          value={Math.round(selectedEl.y)}
                          onChange={(e) => updEl((el) => (el.y = Number(e.target.value) || 0))}
                          className="mt-1 w-full bg-white/10 border border-white/15 rounded-md px-2 py-1.5 text-sm text-white"
                        />
                      </label>
                      <label className="text-[11px] text-white/60">
                        عرض
                        <input
                          type="number"
                          min={12}
                          value={Math.round(selectedEl.w)}
                          onChange={(e) =>
                            updEl((el) => {
                              el.w = Math.max(12, Number(e.target.value) || 12);
                            })
                          }
                          className="mt-1 w-full bg-white/10 border border-white/15 rounded-md px-2 py-1.5 text-sm text-white"
                        />
                      </label>
                      {selectedEl.kind !== 'text' && (
                        <label className="text-[11px] text-white/60">
                          ارتفاع
                          <input
                            type="number"
                            min={4}
                            value={Math.round(selectedEl.h)}
                            onChange={(e) =>
                              updEl((el) => {
                                el.h = Math.max(4, Number(e.target.value) || 4);
                              })
                            }
                            className="mt-1 w-full bg-white/10 border border-white/15 rounded-md px-2 py-1.5 text-sm text-white"
                          />
                        </label>
                      )}
                    </div>

                    <label className="block text-[11px] text-white/60">
                      چرخش: {selectedEl.rot}°
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={selectedEl.rot}
                        onPointerDown={() => pushHistory()}
                        onChange={(e) => updEl((el) => (el.rot = Number(e.target.value)))}
                        className="w-full mt-1 accent-lilac-400"
                      />
                    </label>
                    <label className="block text-[11px] text-white/60">
                      شفافیت: {Math.round(selectedEl.opacity * 100)}٪
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={Math.round(selectedEl.opacity * 100)}
                        onPointerDown={() => pushHistory()}
                        onChange={(e) => updEl((el) => (el.opacity = Number(e.target.value) / 100))}
                        className="w-full mt-1 accent-lilac-400"
                      />
                    </label>

                    {selectedEl.kind === 'text' && (
                      <>
                        <label className="block text-[11px] text-white/60">
                          متن:
                          <textarea
                            ref={textRef}
                            value={selectedEl.text}
                            rows={3}
                            onChange={(e) => updEl((el) => ((el as TextEl).text = e.target.value))}
                            className="mt-1 w-full bg-white/10 border border-white/15 rounded-md px-2.5 py-2 text-sm text-white resize-y"
                          />
                        </label>
                        <div className="flex gap-1.5 flex-wrap">
                          {(['vazir', 'lalezar', 'nastaliq'] as FontKey[]).map((f) => (
                            <button key={f} onClick={() => updEl((el) => ((el as TextEl).font = f), true)} className={(selectedEl as TextEl).font === f ? CHIP_ON : CHIP_OFF}>
                              {FONT_LABEL[f]}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-1.5 flex-wrap">
                          <button
                            onClick={() => updEl((el) => ((el as TextEl).bold = !(el as TextEl).bold), true)}
                            className={(selectedEl as TextEl).bold ? CHIP_ON : CHIP_OFF + ' font-black'}
                          >
                            B
                          </button>
                          <button
                            onClick={() => updEl((el) => ((el as TextEl).italic = !(el as TextEl).italic), true)}
                            className={(selectedEl as TextEl).italic ? CHIP_ON : CHIP_OFF + ' italic'}
                          >
                            I
                          </button>
                          {(['right', 'center', 'left'] as Align[]).map((a) => (
                            <button key={a} onClick={() => updEl((el) => ((el as TextEl).align = a), true)} className={(selectedEl as TextEl).align === a ? CHIP_ON : CHIP_OFF}>
                              {a === 'right' ? 'راست' : a === 'center' ? 'وسط' : 'چپ'}
                            </button>
                          ))}
                        </div>
                        <label className="block text-[11px] text-white/60">
                          اندازهٔ فونت: {(selectedEl as TextEl).size}px
                          <input
                            type="range"
                            min={8}
                            max={240}
                            value={(selectedEl as TextEl).size}
                            onPointerDown={() => pushHistory()}
                            onChange={(e) =>
                              updEl((el) => {
                                const t = el as TextEl;
                                t.size = Number(e.target.value);
                                t.h = measureText(t, measRef.current).h;
                              })
                            }
                            className="w-full mt-1 accent-lilac-400"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-[11px] text-white/60">
                          رنگ متن
                          <input
                            type="color"
                            value={(selectedEl as TextEl).color}
                            onPointerDown={() => pushHistory()}
                            onChange={(e) => updEl((el) => ((el as TextEl).color = e.target.value))}
                            className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                          />
                          <span className="font-mono text-[10px] text-white/50">{(selectedEl as TextEl).color}</span>
                        </label>
                        <div className="flex gap-1.5 flex-wrap items-center">
                          <button
                            onClick={() => updEl((el) => ((el as TextEl).shadow = !(el as TextEl).shadow), true)}
                            className={(selectedEl as TextEl).shadow ? CHIP_ON : CHIP_OFF}
                          >
                            سایه ✦
                          </button>
                          {(selectedEl as TextEl).shadow && (
                            <input
                              type="color"
                              value={(selectedEl as TextEl).shadowColor.startsWith('#') ? (selectedEl as TextEl).shadowColor : '#000000'}
                              onPointerDown={() => pushHistory()}
                              onChange={(e) => updEl((el) => ((el as TextEl).shadowColor = e.target.value))}
                              className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                              title="رنگ سایه"
                            />
                          )}
                        </div>
                      </>
                    )}

                    {selectedEl.kind === 'shape' && (
                      <>
                        {(selectedEl as ShapeEl).shape !== 'line' && (
                          <label className="flex items-center gap-2 text-[11px] text-white/60">
                            رنگ پرکردن
                            <input
                              type="color"
                              value={(selectedEl as ShapeEl).fill.startsWith('#') ? (selectedEl as ShapeEl).fill : '#a78bfa'}
                              onPointerDown={() => pushHistory()}
                              onChange={(e) => updEl((el) => ((el as ShapeEl).fill = e.target.value))}
                              className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                            />
                          </label>
                        )}
                        <label className="flex items-center gap-2 text-[11px] text-white/60">
                          رنگ خط
                          <input
                            type="color"
                            value={(selectedEl as ShapeEl).stroke.startsWith('#') ? (selectedEl as ShapeEl).stroke : '#111827'}
                            onPointerDown={() => pushHistory()}
                            onChange={(e) => updEl((el) => ((el as ShapeEl).stroke = e.target.value))}
                            className="w-9 h-9 rounded cursor-pointer bg-transparent border border-white/25 p-0"
                          />
                        </label>
                        <label className="block text-[11px] text-white/60">
                          ضخامت خط: {(selectedEl as ShapeEl).strokeWidth}px
                          <input
                            type="range"
                            min={0}
                            max={30}
                            value={(selectedEl as ShapeEl).strokeWidth}
                            onPointerDown={() => pushHistory()}
                            onChange={(e) =>
                              updEl((el) => {
                                const s = el as ShapeEl;
                                s.strokeWidth = Number(e.target.value);
                                if (s.shape === 'line') s.h = Math.max(1, s.strokeWidth);
                              })
                            }
                            className="w-full mt-1 accent-lilac-400"
                          />
                        </label>
                        {(selectedEl as ShapeEl).shape === 'rect' && (
                          <label className="block text-[11px] text-white/60">
                            گردی گوشه: {(selectedEl as ShapeEl).radius}px
                            <input
                              type="range"
                              min={0}
                              max={Math.round(Math.min(selectedEl.w, selectedEl.h) / 2)}
                              value={Math.min((selectedEl as ShapeEl).radius, Math.round(Math.min(selectedEl.w, selectedEl.h) / 2))}
                              onPointerDown={() => pushHistory()}
                              onChange={(e) => updEl((el) => ((el as ShapeEl).radius = Number(e.target.value)))}
                              className="w-full mt-1 accent-lilac-400"
                            />
                          </label>
                        )}
                      </>
                    )}

                    {selectedEl.kind === 'image' && <p className="text-[11px] text-white/45 leading-6">💡 برای تغییر اندازه، گوشه‌های تصویر را بکشید؛ برای چرخش، دستهٔ بالای آن را.</p>}
                  </>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* ── صحنهٔ طراحی ── */}
        <main ref={stageRef} className="relative flex-1 min-h-[55vh] lg:min-h-0 overflow-auto bg-[#0a0f1a]">
          <div className="orb-drift absolute top-10 right-16 w-64 h-64 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />
          <div className="orb-drift absolute bottom-16 left-10 w-72 h-72 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" style={{ animationDelay: '-8s' }} />
          <div className="min-h-full flex items-center justify-center p-6 relative">
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={onDoubleClick}
              className="touch-none shadow-[0_24px_70px_-18px_rgba(0,0,0,.85)] rounded-lg bg-slate-800"
            />
            {design.els.length === 0 && design.bg.type !== 'image' && (
              <div className="absolute inset-0 grid place-items-center pointer-events-none">
                <div className="text-center bg-slate-950/70 backdrop-blur-sm rounded-2xl border border-white/10 px-8 py-6 max-w-xs">
                  <PenTool className="w-8 h-8 mx-auto mb-2 text-orange-300" />
                  <p className="font-black text-sm">شروع طراحی کنید ✨</p>
                  <p className="text-[11px] text-white/55 mt-1.5 leading-6">از «قالب» یک طرح آماده بردارید یا از «متن» و «شکل» شروع کنید.</p>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* تولتیپ پایین */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 border border-lilac-400/50 text-white text-sm px-5 py-2.5 rounded-xl shadow-2xl shadow-black/50 pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}
