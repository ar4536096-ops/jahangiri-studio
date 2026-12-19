/**
 * JAHANGIRI STUDIO — ادیتور ویدیو
 * برش زمانی، چرخش/آینه، فیلتر رنگی، متن متحرک (موشن گرافیک)، کنترل صدا،
 * ابعاد حرفه‌ای (عمودی/افقی/مربع) و خروجی واقعی WebM با MediaRecorder + Web Audio.
 * همه‌چیز در مرورگر و واقعی — بدون سرور و بدون نمایشی‌بودن.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clapperboard,
  Download,
  FlipHorizontal,
  FlipVertical,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCw,
  Scissors,
  Sparkles,
  Trash2,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { downloadBlob } from '../lib/share';

/* ── ثابت‌ها ─────────────────────────────────────────────── */

interface AspectDef {
  id: string;
  label: string;
  w: number;
  h: number;
  note?: string;
}

const ASPECTS: AspectDef[] = [
  { id: 'orig', label: 'اصلی', w: 0, h: 0 },
  { id: '16:9', label: '۱۶:۹ افقی', w: 1920, h: 1080, note: 'یوتیوب' },
  { id: '9:16', label: '۹:۱۶ عمودی', w: 1080, h: 1920, note: 'ریلز و شورتس' },
  { id: '1:1', label: '۱:۱ مربع', w: 1080, h: 1080, note: 'اینستاگرام' },
  { id: '4:5', label: '۴:۵', w: 1080, h: 1350 },
  { id: '4:3', label: '۴:۳', w: 1440, h: 1080 },
  { id: '3:4', label: '۳:۴', w: 1080, h: 1440 },
];

interface ColorState {
  b: number;
  c: number;
  s: number;
  sepia: number;
  gray: number;
  hue: number;
}

const DEFAULT_COLOR: ColorState = { b: 100, c: 100, s: 100, sepia: 0, gray: 0, hue: 0 };

const FILTER_PRESETS: Array<{ id: string; label: string; v: ColorState }> = [
  { id: 'none', label: 'اصلی', v: DEFAULT_COLOR },
  { id: 'bw', label: 'سیاه‌وسفید', v: { b: 100, c: 112, s: 0, sepia: 0, gray: 100, hue: 0 } },
  { id: 'sepia', label: 'سپیا', v: { b: 104, c: 95, s: 85, sepia: 70, gray: 0, hue: 0 } },
  { id: 'warm', label: 'گرم', v: { b: 104, c: 106, s: 118, sepia: 20, gray: 0, hue: -6 } },
  { id: 'cold', label: 'سرد', v: { b: 102, c: 108, s: 110, sepia: 0, gray: 0, hue: -14 } },
  { id: 'vivid', label: 'پرانرژی', v: { b: 105, c: 126, s: 148, sepia: 0, gray: 0, hue: 0 } },
  { id: 'dark', label: 'سینمایی', v: { b: 86, c: 120, s: 90, sepia: 12, gray: 0, hue: 0 } },
];

type VideoAnimIn = 'none' | 'fade' | 'zoom' | 'up';
const VIDEO_INS: Array<{ id: VideoAnimIn; label: string }> = [
  { id: 'none', label: 'بدون' },
  { id: 'fade', label: 'محو شدن' },
  { id: 'zoom', label: 'بزرگ‌شدن' },
  { id: 'up', label: 'بالا آمدن' },
];

type TextAnimIn = 'none' | 'fade' | 'up' | 'right' | 'left' | 'zoom' | 'type' | 'bounce' | 'spin';
const TEXT_INS: Array<{ id: TextAnimIn; label: string }> = [
  { id: 'none', label: 'بدون' },
  { id: 'fade', label: 'محو' },
  { id: 'up', label: 'بالا آمدن' },
  { id: 'right', label: 'از راست' },
  { id: 'left', label: 'از چپ' },
  { id: 'zoom', label: 'بزرگ‌شدن' },
  { id: 'type', label: 'تایپ' },
  { id: 'bounce', label: 'ضربه‌ای' },
  { id: 'spin', label: 'چرخش' },
];

type TextLoop = 'none' | 'pulse' | 'shake' | 'float' | 'glow';
const TEXT_LOOPS: Array<{ id: TextLoop; label: string }> = [
  { id: 'none', label: 'بدون' },
  { id: 'pulse', label: 'نبض' },
  { id: 'shake', label: 'لرزش' },
  { id: 'float', label: 'شناور' },
  { id: 'glow', label: 'درخشش' },
];

type TextStyleId = 'plain' | 'shadow' | 'outline' | 'neon' | 'badge' | 'grad';
const TEXT_STYLES: Array<{ id: TextStyleId; label: string }> = [
  { id: 'plain', label: 'ساده' },
  { id: 'shadow', label: 'سایه‌دار' },
  { id: 'outline', label: 'کادردار' },
  { id: 'neon', label: 'نئون' },
  { id: 'badge', label: 'برچسبی' },
  { id: 'grad', label: 'گرادیان' },
];

const TEXT_FONTS: Array<{ id: string; label: string; css: string; bold: boolean }> = [
  { id: 'vazir', label: 'وزیرمتن', css: "'Vazirmatn', Tahoma, sans-serif", bold: true },
  { id: 'lalezar', label: 'لاله‌زار', css: "'Lalezar', Vazirmatn, sans-serif", bold: false },
  { id: 'nastaliq', label: 'نستعلیق', css: "'Noto Nastaliq Urdu', serif", bold: false },
];

const SWATCHES = ['#ffffff', '#ffe066', '#66e0ff', '#ff7ab6', '#111111'];

const QUALITIES: Array<{ id: string; label: string; bitrate: number }> = [
  { id: 'std', label: 'معمولی', bitrate: 2_000_000 },
  { id: 'good', label: 'خوب', bitrate: 5_000_000 },
  { id: 'high', label: 'عالی', bitrate: 10_000_000 },
  { id: 'pro', label: 'حرفه‌ای', bitrate: 16_000_000 },
];

interface TextLayer {
  id: string;
  text: string;
  x: number; // 0..1
  y: number; // 0..1
  size: number; // نسبت ارتفاع قاب
  color: string;
  style: TextStyleId;
  font: string;
  animIn: TextAnimIn;
  loop: TextLoop;
  tIn: number; // ثانیه نسبت به ابتدای برش
  tOut: number;
}

type Tab = 'time' | 'text' | 'fx' | 'audio' | 'out';

const TABS: Array<{ id: Tab; label: string; icon: typeof Scissors }> = [
  { id: 'time', label: 'زمان', icon: Scissors },
  { id: 'text', label: 'متن', icon: Type },
  { id: 'fx', label: 'جلوه', icon: Sparkles },
  { id: 'audio', label: 'صدا', icon: Volume2 },
  { id: 'out', label: 'خروجی', icon: Download },
];

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function fmt(s: number): string {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

interface Props {
  onMenu: () => void;
}

/* ── صفحه ────────────────────────────────────────────────── */

export default function VideoEditorPage({ onMenu }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);
  const playheadRef = useRef<HTMLInputElement | null>(null);
  const bboxesRef = useRef(new Map<string, { x: number; y: number; w: number; h: number }>());
  const dragRef = useRef<{ id: string; ox: number; oy: number } | null>(null);
  const rafRef = useRef(0);
  const exportRafRef = useRef(0);
  const cancelRef = useRef(false);
  const dirtyRef = useRef(true);
  const exportingRef = useRef(false);
  const playingRef = useRef(false);
  const trimRef = useRef({ t0: 0, t1: 0 });
  const acRef = useRef<{
    ctx: AudioContext;
    vol: GainNode;
    monitor: GainNode;
    dest: MediaStreamAudioDestinationNode;
  } | null>(null);

  // ── وضعیت ──
  const [ready, setReady] = useState(false);
  const [meta, setMeta] = useState({ dur: 0, vw: 0, vh: 0 });
  const [trim0, setTrim0] = useState(0);
  const [trim1, setTrim1] = useState(0);
  const [aspect, setAspect] = useState('orig');
  const [fit, setFit] = useState<'cover' | 'fit'>('cover');
  const [rot, setRot] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [vScale, setVScale] = useState(1);
  const [vIn, setVIn] = useState<VideoAnimIn>('none');
  const [vOutFade, setVOutFade] = useState(true);
  const [color, setColor] = useState<ColorState>({ ...DEFAULT_COLOR });
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [quality, setQuality] = useState('high');
  const [outName, setOutName] = useState('جهانگیری-ویدیو');
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [tab, setTab] = useState<Tab>('time');
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err'; id: number } | null>(null);
  const toastTimer = useRef(0);

  const sel = texts.find((t) => t.id === selId) ?? null;
  const dur = meta.dur;

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind, id: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // ── ابعاد خروجی ──
  const outW = useMemo(() => {
    const a = ASPECTS.find((x) => x.id === aspect)!;
    let w = a.w || meta.vw || 1280;
    let h = a.h || meta.vh || 720;
    if (aspect === 'orig' && rot % 180) [w, h] = [h, w];
    return Math.round(w);
  }, [aspect, meta, rot]);
  const outH = useMemo(() => {
    const a = ASPECTS.find((x) => x.id === aspect)!;
    let w = a.w || meta.vw || 1280;
    let h = a.h || meta.vh || 720;
    if (aspect === 'orig' && rot % 180) [w, h] = [h, w];
    return Math.round(h);
  }, [aspect, meta, rot]);

  // ── نگه‌داشتن مقادیر برای حلقه‌ها ──
  trimRef.current = { t0: trim0, t1: trim1 };
  playingRef.current = playing;
  exportingRef.current = exporting;

  const filterCss = () =>
    `brightness(${color.b}%) contrast(${color.c}%) saturate(${color.s}%) sepia(${color.sepia}%) grayscale(${color.gray}%) hue-rotate(${color.hue}deg)`;

  /* ── رسم یک فریم ── */
  const drawTextLayer = (ctx: CanvasRenderingContext2D, L: TextLayer, rel: number, W: number, H: number) => {
    if (rel < L.tIn || rel > L.tOut) return;
    const fontDef = TEXT_FONTS.find((f) => f.id === L.font) ?? TEXT_FONTS[0];
    const fs = Math.max(14, L.size * H);
    ctx.font = `${fontDef.bold ? 'bold ' : ''}${fs}px ${fontDef.css}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const full = L.text || ' ';

    // ورود
    let alpha = 1;
    let dx = 0;
    let dy = 0;
    let sc = 1;
    let rotA = 0;
    let shown = full;
    const p = L.animIn === 'none' ? 1 : clamp((rel - L.tIn) / 0.6, 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    switch (L.animIn) {
      case 'fade':
        alpha = p;
        break;
      case 'up':
        alpha = p;
        dy = (1 - e) * H * 0.06;
        break;
      case 'right':
        alpha = p;
        dx = (1 - e) * W * 0.08;
        break;
      case 'left':
        alpha = p;
        dx = -(1 - e) * W * 0.08;
        break;
      case 'zoom':
        alpha = p;
        sc = 0.55 + 0.45 * e;
        break;
      case 'type':
        shown = full.slice(0, Math.max(0, Math.round(p * full.length)));
        break;
      case 'bounce':
        alpha = Math.min(1, p * 1.6);
        dy = -(1 - e) * H * 0.05;
        sc = 1 + 0.25 * Math.sin(p * Math.PI);
        break;
      case 'spin':
        alpha = p;
        rotA = (1 - e) * Math.PI;
        sc = 0.7 + 0.3 * e;
        break;
      default:
        break;
    }
    // حلقه
    if (L.loop !== 'none') {
      const ph = rel;
      if (L.loop === 'pulse') sc *= 1 + 0.06 * Math.sin(ph * 6);
      else if (L.loop === 'shake') dx += Math.sin(ph * 26) * W * 0.006;
      else if (L.loop === 'float') dy += Math.sin(ph * 2.6) * H * 0.012;
    }
    // خروج (محو پایانی نرم)
    const left = L.tOut - rel;
    if (left < 0.4) alpha *= clamp(left / 0.4, 0, 1);
    if (alpha <= 0.01 || !shown) return;

    const px = L.x * W + dx;
    const py = L.y * H + dy;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(px, py);
    ctx.rotate(rotA);
    ctx.scale(sc, sc);

    const glow = L.loop === 'glow' ? (0.5 + 0.5 * Math.sin(rel * 5)) * fs * 0.55 : 0;
    const measure = ctx.measureText(shown).width;

    switch (L.style) {
      case 'shadow': {
        ctx.shadowColor = 'rgba(0,0,0,.8)';
        ctx.shadowBlur = fs * 0.2;
        ctx.shadowOffsetY = fs * 0.06;
        ctx.fillStyle = L.color;
        ctx.fillText(shown, 0, 0);
        break;
      }
      case 'outline': {
        ctx.lineWidth = Math.max(2, fs * 0.09);
        ctx.strokeStyle = '#000000';
        ctx.lineJoin = 'round';
        ctx.strokeText(shown, 0, 0);
        ctx.fillStyle = L.color;
        ctx.fillText(shown, 0, 0);
        break;
      }
      case 'neon': {
        ctx.shadowColor = L.color;
        ctx.shadowBlur = fs * 0.5 + glow;
        ctx.fillStyle = L.color;
        ctx.fillText(shown, 0, 0);
        ctx.fillText(shown, 0, 0); // دو لایه برای درخشش بیشتر
        break;
      }
      case 'badge': {
        const w = measure + fs * 0.8;
        const h = fs * 1.5;
        ctx.fillStyle = 'rgba(10,8,16,.72)';
        ctx.strokeStyle = 'rgba(255,255,255,.28)';
        ctx.lineWidth = Math.max(1, fs * 0.03);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
        else ctx.rect(-w / 2, -h / 2, w, h);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = L.color;
        ctx.fillText(shown, 0, 0);
        break;
      }
      case 'grad': {
        const g = ctx.createLinearGradient(0, -fs / 2, 0, fs / 2);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, L.color);
        ctx.shadowColor = 'rgba(0,0,0,.6)';
        ctx.shadowBlur = fs * 0.18;
        ctx.fillStyle = g;
        ctx.fillText(shown, 0, 0);
        break;
      }
      default: {
        ctx.fillStyle = L.color;
        ctx.fillText(shown, 0, 0);
      }
    }
    ctx.restore();

    // جعبهٔ برای گرفتن با ماوس
    const bw = measure + fs * 0.6;
    const bh = fs * 1.6;
    bboxesRef.current.set(L.id, { x: px - bw / 2, y: py - bh / 2, w: bw, h: bh });
  };

  const drawFrame = (tAbs: number) => {
    const cv = canvasRef.current;
    const v = videoRef.current;
    if (!cv || !v || !ready) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const W = cv.width;
    const H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const rel = Math.max(0, tAbs - trim0);
    const total = Math.max(0.1, trim1 - trim0);
    const vw = meta.vw;
    const vh = meta.vh;

    if (v.readyState >= 2 && vw > 0 && vh > 0) {
      const sw = rot % 180 ? vh : vw;
      const sh = rot % 180 ? vw : vh;
      let scale = fit === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh);
      scale *= vScale;

      // ورود/خروج ویدیو
      let vAlpha = 1;
      let vDy = 0;
      let vSc = 1;
      if (vIn !== 'none') {
        const p = clamp(rel / 0.9, 0, 1);
        const e = 1 - Math.pow(1 - p, 3);
        if (vIn === 'fade') vAlpha = p;
        else if (vIn === 'zoom') {
          vAlpha = p;
          vSc = 0.82 + 0.18 * e;
        } else if (vIn === 'up') {
          vAlpha = p;
          vDy = (1 - e) * H * 0.1;
        }
      }
      if (vOutFade && total - rel < 0.7) vAlpha *= clamp((total - rel) / 0.7, 0, 1);

      // پس‌زمینهٔ بلور برای پر کردن قاب
      if (fit === 'cover' && Math.abs(W / H - sw / sh) > 0.02) {
        ctx.save();
        ctx.filter = `blur(${Math.max(12, Math.round(H * 0.035))}px) brightness(.5) ${filterCss()}`;
        const bs = Math.max(W / sw, H / sh) * 1.2;
        ctx.translate(W / 2, H / 2);
        ctx.rotate((rot * Math.PI) / 180);
        ctx.drawImage(v, (-vw * bs) / 2, (-vh * bs) / 2, vw * bs, vh * bs);
        ctx.restore();
      }

      // ویدیوی اصلی
      ctx.save();
      ctx.globalAlpha = clamp(vAlpha, 0, 1);
      ctx.filter = filterCss();
      ctx.translate(W / 2, H / 2 + vDy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.scale(vSc, vSc);
      ctx.drawImage(v, (-vw * scale) / 2, (-vh * scale) / 2, vw * scale, vh * scale);
      ctx.restore();
    }

    // متن‌ها
    ctx.filter = 'none';
    for (const L of texts) drawTextLayer(ctx, L, rel, W, H);
  };

  const drawRef = useRef(drawFrame);
  drawRef.current = drawFrame;

  /* ── حلقهٔ پیش‌نمایش ── */
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      const v = videoRef.current;
      if (v && !exportingRef.current) {
        const { t0, t1 } = trimRef.current;
        if (playingRef.current || dirtyRef.current) {
          drawRef.current(v.currentTime);
          dirtyRef.current = false;
        }
        const rel = clamp(v.currentTime - t0, 0, Math.max(0, t1 - t0));
        if (timeLabelRef.current) timeLabelRef.current.textContent = `${fmt(rel)} / ${fmt(t1 - t0)}`;
        if (playheadRef.current && document.activeElement !== playheadRef.current) {
          playheadRef.current.value = String(rel);
        }
        if (playingRef.current && v.currentTime >= t1 - 0.02) {
          v.pause();
          setPlaying(false);
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [ready]);

  // رسم هنگام تغییر هر پارامتر بصری
  useEffect(() => {
    dirtyRef.current = true;
  }, [color, vIn, vOutFade, texts, fit, vScale, rot, flipH, flipV, aspect, trim0, trim1, meta]);

  // اندازهٔ بوم
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    if (cv.width !== outW) cv.width = outW;
    if (cv.height !== outH) cv.height = outH;
    dirtyRef.current = true;
  }, [outW, outH]);

  /* ── صدا ── */
  const ensureAudio = useCallback(() => {
    const v = videoRef.current;
    if (!v) return null;
    if (!acRef.current) {
      try {
        const AC: typeof AudioContext =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AC();
        const src = ctx.createMediaElementSource(v);
        const vol = ctx.createGain();
        const monitor = ctx.createGain();
        const dest = ctx.createMediaStreamDestination();
        src.connect(vol);
        vol.connect(monitor);
        monitor.connect(ctx.destination);
        vol.connect(dest);
        vol.gain.value = muted ? 0 : volume / 100;
        monitor.gain.value = 1;
        acRef.current = { ctx, vol, monitor, dest };
      } catch {
        return null;
      }
    }
    void acRef.current.ctx.resume().catch(() => undefined);
    return acRef.current;
  }, [muted, volume]);

  useEffect(() => {
    if (acRef.current) acRef.current.vol.gain.value = muted ? 0 : volume / 100;
  }, [muted, volume]);

  /* ── بارگذاری ویدیو ── */
  const seekTo = useCallback((t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = clamp(t, 0, Math.max(0, meta.dur - 0.01));
    dirtyRef.current = true;
  }, [meta.dur]);

  const loadFile = useCallback(
    async (f: File) => {
      const v = videoRef.current;
      if (!v) return;
      if (!f.type.startsWith('video/')) {
        notify('این فایل ویدیویی نیست.', 'err');
        return;
      }
      v.pause();
      setPlaying(false);
      if (v.src) URL.revokeObjectURL(v.src);
      v.src = URL.createObjectURL(f);
      v.load();
      try {
        await new Promise<void>((resolve, reject) => {
          const ok = () => resolve();
          const bad = () => reject(new Error('ویدیو قابل خواندن نیست.'));
          v.onloadedmetadata = ok;
          v.onerror = bad;
          window.setTimeout(() => (v.readyState > 0 ? ok() : bad()), 8000);
        });
        // وب‌ام ضبط‌شده ممکن است duration نامتناهی داشته باشد
        let d = v.duration;
        if (!isFinite(d) || d <= 0) {
          v.currentTime = 1e7;
          await new Promise<void>((res) => {
            v.onseeked = () => res();
            window.setTimeout(res, 1500);
          });
          d = v.currentTime || 0;
          v.currentTime = 0;
        }
        setMeta({ dur: d, vw: v.videoWidth, vh: v.videoHeight });
        setTrim0(0);
        setTrim1(d);
        setReady(true);
        setTexts([]);
        setSelId(null);
        setRot(0);
        setFlipH(false);
        setFlipV(false);
        setVScale(1);
        setAspect('orig');
        dirtyRef.current = true;
        notify('ویدیو آماده است ✓');
      } catch (e) {
        notify(e instanceof Error ? e.message : 'ویدیو قابل خواندن نیست.', 'err');
      }
    },
    [notify],
  );

  /* ── پخش ── */
  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v || !ready || exporting) return;
    if (playing) {
      v.pause();
      setPlaying(false);
      return;
    }
    ensureAudio();
    if (v.currentTime < trim0 - 0.05 || v.currentTime >= trim1 - 0.02) v.currentTime = trim0;
    try {
      await v.play();
      setPlaying(true);
    } catch {
      notify('پخش ممکن نشد؛ دوباره تلاش کن.', 'err');
    }
  };

  /* ── متن‌ها ── */
  const addText = () => {
    const total = Math.max(0.5, trim1 - trim0);
    const layer: TextLayer = {
      id: `t${Date.now()}`,
      text: 'متن من',
      x: 0.5,
      y: 0.5,
      size: 0.07,
      color: '#ffffff',
      style: 'badge',
      font: 'vazir',
      animIn: 'up',
      loop: 'none',
      tIn: 0,
      tOut: total,
    };
    setTexts((ts) => [...ts, layer]);
    setSelId(layer.id);
    setTab('text');
    dirtyRef.current = true;
  };

  const updateSel = (patch: Partial<TextLayer>) => {
    if (!selId) return;
    setTexts((ts) => ts.map((t) => (t.id === selId ? { ...t, ...patch } : t)));
    dirtyRef.current = true;
  };

  const removeText = (id: string) => {
    setTexts((ts) => ts.filter((t) => t.id !== id));
    if (selId === id) setSelId(null);
    dirtyRef.current = true;
  };

  /* ── درگ متن روی بوم ── */
  const canvasPoint = (e: React.PointerEvent) => {
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * cv.width,
      y: ((e.clientY - r.top) / r.height) * cv.height,
      W: cv.width,
      H: cv.height,
    };
  };

  const onCanvasDown = (e: React.PointerEvent) => {
    if (!ready || exporting) return;
    const p = canvasPoint(e);
    for (let i = texts.length - 1; i >= 0; i--) {
      const L = texts[i];
      const b = bboxesRef.current.get(L.id);
      if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        setSelId(L.id);
        setTab('text');
        dragRef.current = { id: L.id, ox: p.x / p.W - L.x, oy: p.y / p.H - L.y };
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        return;
      }
    }
    setSelId(null);
  };

  const onCanvasMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const p = canvasPoint(e);
    const nx = clamp(p.x / p.W - d.ox, 0.04, 0.96);
    const ny = clamp(p.y / p.H - d.oy, 0.06, 0.94);
    updateSel({ x: nx, y: ny });
  };

  const onCanvasUp = () => {
    dragRef.current = null;
  };

  /* ── خروجی واقعی ── */
  const startExport = async () => {
    if (exporting || !ready) return;
    const v = videoRef.current;
    const cv = canvasRef.current;
    if (!v || !cv) return;
    const audio = ensureAudio();
    cancelRef.current = false;
    setExporting(true);
    exportingRef.current = true;
    setProgress(0);
    v.pause();
    setPlaying(false);
    v.currentTime = trim0;
    await new Promise<void>((res) => {
      const done = () => res();
      v.onseeked = done;
      window.setTimeout(res, 1200);
    });
    if (audio) audio.monitor.gain.value = 0; // صدا فقط به فایل، نه به بلندگو

    try {
      const canvasStream = cv.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (audio && !muted) tracks.push(...audio.dest.stream.getAudioTracks());
      const stream = new MediaStream(tracks);
      const mime =
        ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) =>
          MediaRecorder.isTypeSupported(m),
        ) ?? '';
      if (!mime) throw new Error('ضبط ویدیو در این مرورگر پشتیبانی نمی‌شود.');
      const rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: QUALITIES.find((q) => q.id === quality)?.bitrate ?? 8_000_000,
      });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      const stopped = new Promise<void>((res) => {
        rec.onstop = () => res();
      });
      rec.start(200);
      await v.play();

      let lastP = -1;
      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = v.currentTime;
          drawRef.current(t);
          const p = clamp((t - trim0) / Math.max(0.1, trim1 - trim0), 0, 1);
          if (p - lastP >= 0.01) {
            lastP = p;
            setProgress(p);
          }
          if (cancelRef.current || t >= trim1 - 0.02 || v.ended) {
            resolve();
            return;
          }
          exportRafRef.current = requestAnimationFrame(tick);
        };
        exportRafRef.current = requestAnimationFrame(tick);
      });

      v.pause();
      drawRef.current(Math.min(v.currentTime, trim1));
      rec.stop();
      await stopped;
      if (audio) audio.monitor.gain.value = 1;

      const blob = new Blob(chunks, { type: 'video/webm' });
      if (cancelRef.current) {
        notify('خروجی لغو شد.');
      } else if (blob.size < 2000) {
        notify('خروجی ساخته نشد؛ دوباره تلاش کن.', 'err');
      } else {
        downloadBlob(blob, `${(outName || 'جهانگیری-ویدیو').trim().replace(/[\\/:*?"<>|]+/g, '-')}.webm`);
        notify('ویدیو ذخیره شد ✓');
      }
    } catch (e) {
      if (audio) audio.monitor.gain.value = 1;
      notify(e instanceof Error ? e.message : 'ساخت خروجی ممکن نشد.', 'err');
    } finally {
      setExporting(false);
      exportingRef.current = false;
      setProgress(0);
      dirtyRef.current = true;
    }
  };

  const cancelExport = () => {
    cancelRef.current = true;
  };

  /* ── پاک‌سازی ── */
  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      cancelAnimationFrame(exportRafRef.current);
      const v = videoRef.current;
      if (v?.src) URL.revokeObjectURL(v.src);
      void acRef.current?.ctx.close().catch(() => undefined);
    },
    [],
  );

  const leave = () => {
    if (exporting) {
      notify('اول خروجی را تمام یا لغو کن.', 'err');
      return;
    }
    onMenu();
  };

  const selTotal = Math.max(0.5, trim1 - trim0);
  const sliderCls = 'w-full accent-lilac-400 cursor-pointer';
  const chipOff = 'bg-white/15 text-white/90 hover:bg-white/25 border border-white/15';
  const chipOn = 'bg-lilac-500 text-white border border-lilac-400 shadow-soft';

  const panel = (
    <div className="flex flex-col h-full min-h-0">
      {/* زبانه‌ها */}
      <div className="flex gap-1 p-2 border-b border-white/10 shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-black transition ${
              tab === t.id ? 'bg-lilac-600 text-white shadow-soft' : 'bg-white/15 text-white/90 hover:bg-white/25'
            }`}
          >
            <t.icon className="w-4.5 h-4.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scroll-thin p-4 space-y-5">
        {!ready && (
          <p className="text-xs text-white/55 leading-6 text-center pt-6">
            اول یک ویدیو انتخاب کن تا ابزارها فعال شوند.
          </p>
        )}

        {/* ── زمان و برش ── */}
        {tab === 'time' && (
          <>
            <div>
              <span className="text-[13px] font-black text-white/75">ابعاد خروجی</span>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {ASPECTS.map((a) => (
                  <button
                    key={a.id}
                    disabled={!ready}
                    onClick={() => setAspect(a.id)}
                    title={a.note}
                    className={`py-2 rounded-xl text-xs font-black transition disabled:opacity-40 ${
                      aspect === a.id ? chipOn : chipOff
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/55 mt-2 leading-5">
                {outW} × {outH} پیکسل — خروجی {aspect === '16:9' || aspect === '4:3' ? 'افقی' : aspect === '9:16' || aspect === '3:4' ? 'عمودی' : aspect === 'orig' ? 'با اندازهٔ ویدیو' : 'مربع/میانی'}
              </p>
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1">
                <span className="font-black text-white/75">بزرگ‌نمایی ویدیو در قاب</span>
                <span className="text-lilac-300 font-black">{Math.round(vScale * 100)}٪</span>
              </div>
              <input
                type="range"
                min={100}
                max={250}
                value={Math.round(vScale * 100)}
                disabled={!ready}
                onChange={(e) => {
                  setVScale(+e.target.value / 100);
                  dirtyRef.current = true;
                }}
                className={sliderCls}
              />
            </div>

            <div>
              <span className="text-[13px] font-black text-white/75">پر کردن قاب</span>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                <button
                  disabled={!ready}
                  onClick={() => setFit('cover')}
                  className={`py-2 rounded-xl text-xs font-black transition disabled:opacity-40 ${fit === 'cover' ? chipOn : chipOff}`}
                >
                  بلور دور تا دور
                </button>
                <button
                  disabled={!ready}
                  onClick={() => setFit('fit')}
                  className={`py-2 rounded-xl text-xs font-black transition disabled:opacity-40 ${fit === 'fit' ? chipOn : chipOff}`}
                >
                  حاشیهٔ مشکی
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                disabled={!ready}
                onClick={() => {
                  setRot((r) => (r + 90) % 360);
                  dirtyRef.current = true;
                }}
                className="btn btn-soft !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-2 text-xs disabled:opacity-40"
              >
                <RotateCw className="w-4 h-4" /> چرخش
              </button>
              <button
                disabled={!ready}
                onClick={() => {
                  setFlipH((f) => !f);
                  dirtyRef.current = true;
                }}
                className={`btn !py-2 text-xs border transition disabled:opacity-40 ${
                  flipH ? 'bg-lilac-500 border-lilac-400 text-white' : 'bg-white/15 border-white/20 text-white/90 hover:bg-white/25'
                }`}
              >
                <FlipHorizontal className="w-4 h-4" /> آینه
              </button>
              <button
                disabled={!ready}
                onClick={() => {
                  setFlipV((f) => !f);
                  dirtyRef.current = true;
                }}
                className={`btn !py-2 text-xs border transition disabled:opacity-40 ${
                  flipV ? 'bg-lilac-500 border-lilac-400 text-white' : 'bg-white/15 border-white/20 text-white/90 hover:bg-white/25'
                }`}
              >
                <FlipVertical className="w-4 h-4" /> عمودی
              </button>
            </div>

            <div>
              <span className="text-[13px] font-black text-white/75">برش زمانی</span>
              <div className="mt-2 space-y-3 rounded-xl bg-white/10 border border-white/15 p-3.5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-black text-white/80">شروع</span>
                    <span className="text-lilac-300 font-black">{fmt(trim0)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, dur)}
                    step={0.05}
                    value={trim0}
                    disabled={!ready}
                    onChange={(e) => setTrim0(Math.min(+e.target.value, trim1 - 0.2))}
                    className={sliderCls}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-black text-white/80">پایان</span>
                    <span className="text-lilac-300 font-black">{fmt(trim1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, dur)}
                    step={0.05}
                    value={trim1}
                    disabled={!ready}
                    onChange={(e) => setTrim1(Math.max(+e.target.value, trim0 + 0.2))}
                    className={sliderCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={!ready}
                    onClick={() => {
                      const v = videoRef.current;
                      if (v) setTrim0(Math.min(v.currentTime, trim1 - 0.2));
                    }}
                    className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-2 text-xs"
                  >
                    شروع از اینجا
                  </button>
                  <button
                    disabled={!ready}
                    onClick={() => {
                      const v = videoRef.current;
                      if (v) setTrim1(Math.max(v.currentTime, trim0 + 0.2));
                    }}
                    className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-2 text-xs"
                  >
                    پایان اینجا
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="text-[13px] font-black text-white/75">انیمیشن ورود ویدیو</span>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {VIDEO_INS.map((a) => (
                  <button
                    key={a.id}
                    disabled={!ready}
                    onClick={() => setVIn(a.id)}
                    className={`py-2 rounded-xl text-[11px] font-black transition disabled:opacity-40 ${
                      vIn === a.id ? chipOn : chipOff
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              <label className="mt-2.5 flex items-center gap-2 text-xs font-black text-white/85 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={vOutFade}
                  disabled={!ready}
                  onChange={(e) => setVOutFade(e.target.checked)}
                  className="w-4 h-4 accent-lilac-500"
                />
                محو شدن در پایان
              </label>
            </div>
          </>
        )}

        {/* ── متن ── */}
        {tab === 'text' && (
          <>
            <button
              disabled={!ready}
              onClick={addText}
              className="btn btn-primary w-full !py-2.5 disabled:opacity-40"
            >
              <Plus className="w-4 h-4" /> افزودن متن
            </button>

            {texts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {texts.map((t, i) => (
                  <button
                    key={t.id}
                    onClick={() => setSelId(t.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-black transition max-w-[9.5rem] truncate ${
                      selId === t.id ? chipOn : chipOff
                    }`}
                  >
                    {i + 1}: {t.text || 'متن'}
                  </button>
                ))}
              </div>
            )}

            {sel ? (
              <div className="space-y-3.5">
                <label className="block">
                  <span className="text-[13px] font-black text-white/75">متن</span>
                  <textarea
                    value={sel.text}
                    onChange={(e) => updateSel({ text: e.target.value })}
                    rows={2}
                    className="mt-1.5 w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-lilac-400 resize-none"
                    placeholder="متن را بنویس…"
                  />
                </label>

                <div>
                  <span className="text-[13px] font-black text-white/75">فونت</span>
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    {TEXT_FONTS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => updateSel({ font: f.id })}
                        className={`py-2 rounded-xl text-xs font-black transition ${sel.font === f.id ? chipOn : chipOff}`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[13px] font-black text-white/75">رنگ</span>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {SWATCHES.map((c) => (
                      <button
                        key={c}
                        onClick={() => updateSel({ color: c })}
                        aria-label={`رنگ ${c}`}
                        style={{ background: c }}
                        className={`w-8 h-8 rounded-lg border-2 transition ${sel.color === c ? 'border-lilac-400 scale-110' : 'border-white/25'}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={sel.color}
                      onChange={(e) => updateSel({ color: e.target.value })}
                      aria-label="رنگ دلخواه"
                      className="w-9 h-8 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[13px] font-black text-white/75">اندازه</span>
                  <div className="flex justify-between text-xs mt-1 mb-1">
                    <span className="text-white/60">متن</span>
                    <span className="text-lilac-300 font-black">{Math.round(sel.size * 1000) / 10}٪</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={160}
                    value={Math.round(sel.size * 1000)}
                    onChange={(e) => updateSel({ size: +e.target.value / 1000 })}
                    className={sliderCls}
                  />
                </div>

                <div>
                  <span className="text-[13px] font-black text-white/75">استایل متن</span>
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    {TEXT_STYLES.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => updateSel({ style: s.id })}
                        className={`py-2 rounded-xl text-xs font-black transition ${sel.style === s.id ? chipOn : chipOff}`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[13px] font-black text-white/75">انیمیشن ورود</span>
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    {TEXT_INS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => updateSel({ animIn: a.id })}
                        className={`py-2 rounded-xl text-xs font-black transition ${sel.animIn === a.id ? chipOn : chipOff}`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[13px] font-black text-white/75">انیمیشن پیوسته</span>
                  <div className="grid grid-cols-5 gap-1.5 mt-2">
                    {TEXT_LOOPS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => updateSel({ loop: a.id })}
                        className={`py-2 rounded-xl text-[11px] font-black transition ${sel.loop === a.id ? chipOn : chipOff}`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-black text-white/80">شروع نمایش</span>
                      <span className="text-lilac-300 font-black">{sel.tIn.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={selTotal}
                      step={0.1}
                      value={Math.min(sel.tIn, selTotal)}
                      onChange={(e) => updateSel({ tIn: Math.min(+e.target.value, sel.tOut - 0.2) })}
                      className={sliderCls}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-black text-white/80">پایان نمایش</span>
                      <span className="text-lilac-300 font-black">{sel.tOut.toFixed(1)}s</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={selTotal}
                      step={0.1}
                      value={Math.min(sel.tOut, selTotal)}
                      onChange={(e) => updateSel({ tOut: Math.max(+e.target.value, sel.tIn + 0.2) })}
                      className={sliderCls}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => removeText(sel.id)}
                    className="btn flex-1 !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-2 text-xs"
                  >
                    <Trash2 className="w-4 h-4" /> حذف این متن
                  </button>
                </div>
                <p className="text-xs text-white/55 leading-5">متن را روی تصویر بکشید و جابه‌جا کنید.</p>
              </div>
            ) : (
              texts.length === 0 && (
                <p className="text-xs text-white/55 leading-6 text-center pt-2">
                  با «افزودن متن» یک عنوان متحرک روی ویدیو بگذار — بعد استایل و انیمیشنش را انتخاب کن.
                </p>
              )
            )}
          </>
        )}

        {/* ── جلوه ── */}
        {tab === 'fx' && (
          <>
            <div>
              <span className="text-[13px] font-black text-white/75">فیلتر رنگی</span>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {FILTER_PRESETS.map((f) => (
                  <button
                    key={f.id}
                    disabled={!ready}
                    onClick={() => {
                      setColor({ ...f.v });
                      dirtyRef.current = true;
                    }}
                    className={`py-2 rounded-xl text-xs font-black transition disabled:opacity-40 ${
                      color.b === f.v.b && color.c === f.v.c && color.s === f.v.s && color.sepia === f.v.sepia && color.gray === f.v.gray && color.hue === f.v.hue
                        ? chipOn
                        : chipOff
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {(
              [
                ['b', 'روشنایی', 40, 170],
                ['c', 'کنتراست', 40, 180],
                ['s', 'اشباع', 0, 220],
              ] as Array<['b' | 'c' | 's', string, number, number]>
            ).map(([k, label, min, max]) => (
              <div key={k}>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-black text-white/75">{label}</span>
                  <span className="text-lilac-300 font-black">{color[k]}٪</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={color[k]}
                  disabled={!ready}
                  onChange={(e) => {
                    setColor({ ...color, [k]: +e.target.value });
                    dirtyRef.current = true;
                  }}
                  className={sliderCls}
                />
              </div>
            ))}

            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
              <p className="text-xs text-white/70 leading-6">
                جلوه‌ها هم در پیش‌نمایش و هم در خروجی نهایی اعمال می‌شوند. «پرانرژی» برای کلیپ‌های تبلیغاتی و «سینمایی»
                برای حالت تیرهٔ جدی عالی است.
              </p>
            </div>
          </>
        )}

        {/* ── صدا ── */}
        {tab === 'audio' && (
          <>
            <div className="flex gap-2">
              <button
                disabled={!ready}
                onClick={() => setMuted((m) => !m)}
                title={muted ? 'روشن کردن صدا' : 'بی‌صدا کردن'}
                className={`btn flex-1 !py-2.5 text-xs border transition disabled:opacity-40 ${
                  muted ? 'bg-rose-500/85 border-rose-400 text-white' : 'bg-white/15 border-white/20 text-white/90 hover:bg-white/25'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {muted ? 'بی‌صدا است' : 'صدا دارد'}
              </button>
              <button
                disabled={!ready}
                onClick={() => {
                  setMuted(false);
                  setVolume(200);
                }}
                title="بلندتر"
                className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !px-4 !py-2.5 text-xs disabled:opacity-40"
              >
                بلندتر
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[13px] mb-1">
                <span className="font-black text-white/75">بلندی صدا</span>
                <span className="text-lilac-300 font-black">{muted ? 'بی‌صدا' : `${volume}٪`}</span>
              </div>
              <input
                type="range"
                min={0}
                max={200}
                value={volume}
                disabled={!ready || muted}
                onChange={(e) => setVolume(+e.target.value)}
                className={sliderCls}
              />
              <p className="text-xs text-white/55 mt-1.5 leading-5">
                صدا در فایل خروجی هم لحاظ می‌شود؛ حداکثر ۲۰۰٪ برای بلند کردن صدای ضعیف.
              </p>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-2 text-xs text-white/75 leading-6">
              <p>• بی‌صدا کردن = فایل خروجی بدون صدا.</p>
              <p>• پیش‌نمایش و خروجی از یک مسیر صدا استفاده می‌کنند؛ کاملاً واقعی.</p>
            </div>
          </>
        )}

        {/* ── خروجی ── */}
        {tab === 'out' && (
          <>
            <div>
              <span className="text-[13px] font-black text-white/75">کیفیت خروجی</span>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {QUALITIES.map((q) => (
                  <button
                    key={q.id}
                    disabled={!ready}
                    onClick={() => setQuality(q.id)}
                    className={`py-2 rounded-xl text-xs font-black transition disabled:opacity-40 ${
                      quality === q.id ? chipOn : chipOff
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/55 mt-2 leading-5">
                {outW}×{outH} • WebM • نرخ بیت {((QUALITIES.find((q) => q.id === quality)?.bitrate ?? 0) / 1_000_000).toFixed(0)} مگابیت
              </p>
            </div>

            <label className="block">
              <span className="text-[13px] font-black text-white/75">نام فایل</span>
              <input
                value={outName}
                onChange={(e) => setOutName(e.target.value)}
                className="mt-1.5 w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-lilac-400"
              />
            </label>

            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-xs text-white/70 leading-6">
              ویدیو در همین مرورگر و واقعاً ساخته می‌شود (زمانِ ضبط ≈ طول بازهٔ انتخابی). فرمت WebM — قابل پخش در همهٔ
              مرورگرها و آپلود در اینستاگرام، یوتیوب و شورتس.
            </div>

            <button
              className="btn btn-primary w-full !py-3 text-base disabled:opacity-50"
              disabled={!ready || exporting}
              onClick={() => void startExport()}
            >
              {exporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              {exporting ? 'در حال ساخت…' : 'ساخت ویدیو و دانلود'}
            </button>

            {exporting && (
              <div className="space-y-2">
                <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-lilac-500 to-fuchsia-500 transition-[width] duration-200"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-black text-white/80">
                  <span>در حال ضبط… {Math.round(progress * 100)}٪</span>
                  <button onClick={cancelExport} className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-1.5 !px-3 text-xs">
                    انصراف
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-[#100e16] text-white overflow-hidden select-none">
      {/* ── سربرگ ── */}
      <header className="h-14 shrink-0 flex items-center gap-2 px-3 bg-[#16131f] border-b border-white/10">
        <button className="btn btn-soft !px-3 !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25" title="بازگشت به منو" onClick={leave}>
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">منو</span>
        </button>
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center shadow-soft shrink-0">
          <Clapperboard className="w-4 h-4 text-white" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg leading-tight text-white truncate">ادیت ویدیو</h1>
        </div>
        <span className="hidden lg:inline text-xs text-white/45 mr-3">برش، متن متحرک، جلوه، صدا و خروجی حرفه‌ای</span>
        <div className="ms-auto flex items-center gap-2">
          <span className="hidden sm:inline text-xs font-black text-lilac-300 bg-white/10 border border-white/15 rounded-full px-3 py-1.5">
            {ready ? `${outW}×${outH}` : 'بدون ویدیو'}
          </span>
        </div>
      </header>

      {/* ── بدنه ── */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* صحنه */}
        <div className="flex-1 min-h-0 flex flex-col">
          <div
            ref={undefined}
            className="flex-1 min-h-0 relative bg-black flex items-center justify-center p-3 overflow-hidden"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void loadFile(f);
            }}
          >
            {ready ? (
              <canvas
                ref={canvasRef}
                onPointerDown={onCanvasDown}
                onPointerMove={onCanvasMove}
                onPointerUp={onCanvasUp}
                onPointerCancel={onCanvasUp}
                className="max-w-full max-h-full shadow-[0_10px_60px_rgba(0,0,0,.6)] cursor-move"
                style={{ touchAction: 'none' }}
              />
            ) : (
              <div className="w-full max-w-md rounded-3xl border-2 border-dashed border-fuchsia-400/40 bg-fuchsia-500/10 backdrop-blur-sm p-8 text-center animate-slide-up">
                <span className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center shadow-pop">
                  <Clapperboard className="w-8 h-8 text-white" />
                </span>
                <h2 className="mt-4 font-display text-2xl text-white">ویدیوی خود را انتخاب کنید</h2>
                <p className="mt-2 text-sm text-white/55 leading-6">
                  اینجا بکشید و رها کنید یا از دستگاه انتخاب کنید.
                  <br />
                  MP4، WebM و MOV پشتیبانی می‌شود.
                </p>
                <button className="btn btn-primary mt-5 !py-3 !px-8" onClick={() => fileRef.current?.click()}>
                  <Play className="w-5 h-5" /> انتخاب ویدیو
                </button>
              </div>
            )}

            {/* پیشرفت خروجی روی صحنه */}
            {exporting && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="w-full max-w-sm rounded-2xl bg-[#16131f] border border-white/15 p-5 text-center space-y-4">
                  <div className="flex items-center justify-center gap-2 text-sm font-black text-white">
                    <Loader2 className="w-4 h-4 animate-spin text-lilac-300" /> در حال ساخت ویدیو…
                  </div>
                  <div className="h-3 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-lilac-500 to-fuchsia-500 transition-[width] duration-200"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-white/80">{Math.round(progress * 100)}٪</span>
                    <button
                      onClick={cancelExport}
                      className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !py-1.5 !px-4 text-xs"
                    >
                      انصراف
                    </button>
                  </div>
                  <p className="text-[11px] text-white/50">زمان ضبط ≈ طول بازهٔ انتخابی — پنجره را نبند.</p>
                </div>
              </div>
            )}
          </div>

          {/* نوار کنترل */}
          <div className="shrink-0 bg-[#16131f] border-t border-white/10 px-3 py-2.5 flex items-center gap-2.5">
            <button
              title={playing ? 'توقف' : 'پخش'}
              disabled={!ready || exporting}
              onClick={() => void togglePlay()}
              className="w-10 h-10 rounded-xl bg-lilac-500 hover:bg-lilac-600 text-white flex items-center justify-center transition disabled:opacity-40 shrink-0"
            >
              {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <span ref={timeLabelRef} className="text-xs font-black text-white/85 tabular-nums shrink-0 w-[8.5rem]">
              0:00 / 0:00
            </span>
            <input
              ref={playheadRef}
              type="range"
              min={0}
              max={Math.max(0.1, trim1 - trim0)}
              step={0.01}
              defaultValue={0}
              disabled={!ready || exporting}
              onInput={(e) => {
                const rel = +(e.target as HTMLInputElement).value;
                seekTo(trim0 + rel);
              }}
              className="flex-1 accent-lilac-400 cursor-pointer"
              aria-label="جابه‌جایی زمان"
            />
            <button
              disabled={!ready || exporting}
              onClick={() => fileRef.current?.click()}
              title="ویدیوی دیگر"
              className="btn !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 !px-3 !py-2 text-xs shrink-0 disabled:opacity-40"
            >
              تعویض ویدیو
            </button>
          </div>
        </div>

        {/* پنل ابزار */}
        <aside className="shrink-0 bg-[#16131f] border-t lg:border-t-0 lg:border-s border-white/10 h-[48vh] lg:h-auto lg:w-[340px] max-h-full">
          {panel}
        </aside>
      </div>

      {/* ورودی فایل پنهان */}
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadFile(f);
          e.target.value = '';
        }}
      />

      {/* ویدیوی پنهان (منبع صدا/فریم) */}
      <video ref={videoRef} className="hidden" playsInline preload="auto" crossOrigin="anonymous" />

      {/* اعلان */}
      {toast && (
        <div
          key={toast.id}
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 animate-slide-up rounded-2xl px-5 py-2.5 text-sm font-black shadow-pop border ${
            toast.kind === 'ok' ? 'bg-white text-ink border-lilac-100' : 'bg-rose-600 text-white border-rose-400'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
