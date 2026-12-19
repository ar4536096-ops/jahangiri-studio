/**
 * JAHANGIRI STUDIO — ویرایشگر عکس
 * یک صفحهٔ واحد برای گوشی و کامپیوتر:
 * انتخاب عکس ← حذف پس‌زمینه (هوش مصنوعی / جادویی / پاک‌کن) ← برش و چرخش ← رنگ ← خروجی چندفرمت
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crop,
  Download,
  Eraser,
  FlipHorizontal,
  FlipVertical,
  ImagePlus,
  Loader2,
  Maximize2,
  Palette,
  Redo2,
  RotateCw,
  Sparkles,
  Undo2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getPhoto, newPhotoId, savePhoto, type PhotoRecord } from '../lib/photoHistory';
import {
  ColorParams,
  DEFAULT_COLOR,
  PresetId,
  Rect,
  autoLevels,
  bytesLabel,
  cloneCanvas,
  composeInto,
  cropPair,
  cssFilter,
  createCanvas,
  ctx2d,
  extOf,
  featherMask,
  flipPair,
  fullMask,
  isDefaultColor,
  loadFileToCanvas,
  maskFromAlpha,
  maxRectForRatio,
  ratioValue,
  renderExport,
  rotate90Pair,
  wandErase,
} from './imageOps';

type Tool = 'crop' | 'bg' | 'color' | 'out';
type BgMode = 'wand' | 'brush';
type BrushMode = 'erase' | 'restore';

interface Props {
  onMenu: () => void;
  /** شناسهٔ ورودی تاریخچه برای ادامهٔ ویرایش */
  resumeId?: string | null;
  onResumeUsed?: () => void;
}

interface HistEntry {
  orig: HTMLCanvasElement;
  mask: HTMLCanvasElement;
}

const MAX_HISTORY = 4;
const MIN_CROP = 36; // حداقل اندازهٔ قاب بر حسب پیکسل تصویر

const TABS: Array<{ id: Tool; label: string; icon: typeof Crop }> = [
  { id: 'crop', label: 'برش', icon: Crop },
  { id: 'bg', label: 'پس‌زمینه', icon: Wand2 },
  { id: 'color', label: 'رنگ', icon: Palette },
  { id: 'out', label: 'خروجی', icon: Download },
];

const RATIOS: Array<{ id: string; label: string }> = [
  { id: 'free', label: 'آزاد' },
  { id: '1:1', label: '۱:۱' },
  { id: '4:5', label: '۴:۵' },
  { id: '3:2', label: '۳:۲' },
  { id: '16:9', label: '۱۶:۹' },
  { id: '9:16', label: '۹:۱۶' },
  { id: 'a4', label: 'A4' },
];

const PRESETS: Array<{ id: PresetId; label: string }> = [
  { id: 'none', label: 'اصلی' },
  { id: 'bw', label: 'سیاه‌وسفید' },
  { id: 'warm', label: 'گرم' },
  { id: 'cold', label: 'سرد' },
  { id: 'vintage', label: 'وینتج' },
  { id: 'pop', label: 'پرکنتراست' },
];

const CHECKER =
  'linear-gradient(45deg,#1b1a22 25%,transparent 25%),linear-gradient(-45deg,#1b1a22 25%,transparent 25%),' +
  'linear-gradient(45deg,transparent 75%,#1b1a22 75%),linear-gradient(-45deg,transparent 75%,#1b1a22 75%)';
const CHECKER_POS = '0 0,0 11px,11px -11px,-11px 0';

type CropMode = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** محاسبهٔ قاب برش با رعایت نسبت و محدودیت تصویر */
function resizeRect(mode: CropMode, r0: Rect, dx: number, dy: number, ratio: number | null, W: number, H: number): Rect {
  if (mode === 'move') {
    return {
      x: clamp(r0.x + dx, 0, W - r0.w),
      y: clamp(r0.y + dy, 0, H - r0.h),
      w: r0.w,
      h: r0.h,
    };
  }
  let left = r0.x;
  let top = r0.y;
  let right = r0.x + r0.w;
  let bottom = r0.y + r0.h;
  if (mode.includes('w')) left = clamp(left + dx, 0, right - MIN_CROP);
  if (mode.includes('e')) right = clamp(right + dx, left + MIN_CROP, W);
  if (mode.includes('n')) top = clamp(top + dy, 0, bottom - MIN_CROP);
  if (mode.includes('s')) bottom = clamp(bottom + dy, top + MIN_CROP, H);
  let w = right - left;
  let h = bottom - top;

  if (ratio) {
    if (mode === 'n' || mode === 's') {
      w = h * ratio;
      const cx = r0.x + r0.w / 2;
      left = clamp(cx - w / 2, 0, W - w);
      right = left + w;
    } else if (mode === 'e' || mode === 'w') {
      h = w / ratio;
      const cy = r0.y + r0.h / 2;
      top = clamp(cy - h / 2, 0, H - h);
      bottom = top + h;
    } else {
      // گوشه: لنگر گوشهٔ مقابل ثابت می‌ماند
      const anchorX = mode.includes('w') ? r0.x + r0.w : r0.x;
      const anchorY = mode.includes('n') ? r0.y + r0.h : r0.y;
      h = w / ratio;
      if (mode.includes('n')) top = anchorY - h;
      else bottom = anchorY + h;
      if (top < 0 || bottom > H) {
        h = mode.includes('n') ? anchorY : H - anchorY;
        w = h * ratio;
        top = mode.includes('n') ? anchorY - h : anchorY;
        bottom = top + h;
        if (bottom > H) {
          h = H - (mode.includes('n') ? anchorY - h : top);
        }
      }
      if (mode.includes('w')) left = anchorX - w;
      else right = anchorX + w;
      if (left < 0) {
        left = 0;
        w = right - left;
        h = w / ratio;
        if (mode.includes('n')) top = anchorY - h;
        else bottom = anchorY + h;
      } else if (right > W) {
        right = W;
        w = right - left;
        h = w / ratio;
        if (mode.includes('n')) top = anchorY - h;
        else bottom = anchorY + h;
      } else {
        right = left + w;
      }
      if (mode.includes('n')) bottom = top + h;
      else top = bottom - h;
      if (top < 0) {
        top = 0;
        h = bottom - top;
        w = h * ratio;
        if (mode.includes('w')) left = anchorX - w;
        else right = anchorX + w;
        left = clamp(left, 0, W - w);
        right = left + w;
      }
      return { x: Math.round(left), y: Math.round(top), w: Math.round(w), h: Math.round(h) };
    }
  }
  return {
    x: Math.round(clamp(left, 0, W)),
    y: Math.round(clamp(top, 0, H)),
    w: Math.round(clamp(w, MIN_CROP, W)),
    h: Math.round(clamp(h, MIN_CROP, H)),
  };
}

export default function PhotoEditorPage({ onMenu, resumeId, onResumeUsed }: Props) {
  // ── لایه‌های کاری ──
  const origRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const displayRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<HistEntry[]>([]);
  const histIdxRef = useRef(-1);
  const [, force] = useReducer((x: number) => x + 1, 0);

  // ── وضعیت UI ──
  const [tool, setTool] = useState<Tool>('crop');
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err'; id: number } | null>(null);
  const toastTimer = useRef(0);

  // نما
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });
  const stageSizeRef = useRef({ w: 0, h: 0 });
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const fitRef = useRef({ scale: 1, x: 0, y: 0 });
  const viewDirtyRef = useRef(false);

  // برش
  const [ratio, setRatio] = useState('free');
  const [cropRect, setCropRect] = useState<Rect | null>(null);
  const cropDragRef = useRef<{ mode: CropMode; sx: number; sy: number; r0: Rect } | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  // پس‌زمینه
  const [bgMode, setBgMode] = useState<BgMode>('wand');
  const [brushMode, setBrushMode] = useState<BrushMode>('erase');
  const [brushSize, setBrushSize] = useState(64);
  const [tolerance, setTolerance] = useState(28);
  const [aiBusy, setAiBusy] = useState<string | null>(null);
  const [aiErr, setAiErr] = useState<string | null>(null);
  const brushRef = useRef({ active: false, lastX: 0, lastY: 0, changed: false });
  const strokeModeRef = useRef<BrushMode>('erase');

  // رنگ
  const [color, setColor] = useState<ColorParams>({ ...DEFAULT_COLOR });
  const [preset, setPreset] = useState<PresetId>('none');

  // خروجی
  const [fmt, setFmt] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [quality, setQuality] = useState(0.96);
  const [sizeMode, setSizeMode] = useState<'orig' | '1280' | '1920' | 'custom'>('orig');
  const [customW, setCustomW] = useState(1600);
  const [fileName, setFileName] = useState('جهانگیری-عکس');
  const [estSize, setEstSize] = useState<number | null>(null);
  const [estBusy, setEstBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [lastSize, setLastSize] = useState<number | null>(null);

  // لمس/ماوس
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{ ax: number; ay: number; dist0: number; scale0: number } | null>(null);
  const panRef = useRef<{ px: number; py: number; vx: number; vy: number } | null>(null);
  const lastTapRef = useRef(0);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef(0);
  const photoIdRef = useRef<string | null>(null);
  const photoDirtyRef = useRef(false);
  const lastExportRef = useRef<Blob | null>(null);
  const histVersion = histIdxRef.current; // eslint-disable-line

  const hasImage = dims.w > 0;
  const filterCss = useMemo(() => cssFilter(color, preset), [color, preset]);
  const ratioVal = useMemo(() => ratioValue(ratio), [ratio]);

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind, id: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // ── ذخیره در تاریخچه ──
  const persistCurrent = useCallback(async (): Promise<void> => {
    const orig = origRef.current;
    const mask = maskRef.current;
    if (!orig || !mask) return;
    try {
      const id = photoIdRef.current ?? newPhotoId();
      photoIdRef.current = id;
      const prev = await getPhoto(id);
      const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
        new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('ساخت تصویر ناموفق بود.'))), type, q));
      const [origBlob, maskBlob, thumbBlob] = await Promise.all([
        toBlob(orig, 'image/jpeg', 0.94),
        toBlob(mask, 'image/png'),
        renderExport(orig, mask, { fmt: 'jpeg', quality: 0.85, maxW: 480, color, preset }),
      ]);
      const thumbUrl = await new Promise<string>((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result));
        fr.onerror = () => rej(new Error('خواندن بندانگشتی ناموفق بود.'));
        fr.readAsDataURL(thumbBlob);
      });
      const now = Date.now();
      const rec: PhotoRecord = {
        id,
        title: fileName.trim() || prev?.title || 'عکس ویرایش‌شده',
        name: fileName.trim() || 'جهانگیری-عکس',
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
        thumb: thumbUrl,
        origBlob,
        maskBlob,
        exportBlob: lastExportRef.current ?? prev?.exportBlob ?? null,
        w: orig.width,
        h: orig.height,
        color: { ...color },
        preset,
      };
      await savePhoto(rec);
      photoDirtyRef.current = false;
    } catch {
      // ذخیرهٔ تاریخچه اختیاری است — خطا ویرایش را متوقف نمی‌کند
    }
  }, [color, preset, fileName]);

  // ── ترکیب نمایش (rAF) ──
  const scheduleCompose = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const orig = origRef.current;
      const mask = maskRef.current;
      const disp = displayRef.current;
      if (!orig || !mask) return;
      if (!disp) {
        // بوم هنوز به DOM وصل نشده — در فریم بعد دوباره
        scheduleCompose();
        return;
      }
      if (disp.width !== orig.width || disp.height !== orig.height) {
        disp.width = orig.width;
        disp.height = orig.height;
      }
      composeInto(disp, orig, mask);
    });
  }, []);

  // ── تاریخچه ──
  const pushHistory = useCallback(() => {
    const orig = origRef.current;
    const mask = maskRef.current;
    if (!orig || !mask) return;
    photoDirtyRef.current = true;
    const arr = historyRef.current.slice(0, histIdxRef.current + 1);
    arr.push({ orig: cloneCanvas(orig), mask: cloneCanvas(mask) });
    while (arr.length > MAX_HISTORY) arr.shift();
    historyRef.current = arr;
    histIdxRef.current = arr.length - 1;
    force();
  }, []);

  const computeFit = useCallback((w: number, h: number) => {
    const st = stageSizeRef.current;
    if (!st.w || !st.h || !w || !h) return { scale: 1, x: 0, y: 0 };
    const s = Math.min(st.w / w, st.h / h, 2);
    return { scale: s, x: (st.w - w * s) / 2, y: (st.h - h * s) / 2 };
  }, []);

  const fitView = useCallback(() => {
    const orig = origRef.current;
    if (!orig) return;
    const f = computeFit(orig.width, orig.height);
    fitRef.current = f;
    viewDirtyRef.current = false;
    setView(f);
  }, [computeFit]);

  const restoreAt = useCallback(
    (i: number) => {
      const e = historyRef.current[i];
      if (!e) return;
      origRef.current = cloneCanvas(e.orig);
      maskRef.current = cloneCanvas(e.mask);
      histIdxRef.current = i;
      setDims({ w: e.orig.width, h: e.orig.height });
      const f = computeFit(e.orig.width, e.orig.height);
      fitRef.current = f;
      viewDirtyRef.current = false;
      setView(f);
      setCropRect(maxRectForRatio(e.orig.width, e.orig.height, ratioValue(ratio)));
      scheduleCompose();
      force();
    },
    [computeFit, ratio, scheduleCompose],
  );

  const undo = useCallback(() => {
    if (histIdxRef.current > 0) restoreAt(histIdxRef.current - 1);
  }, [restoreAt]);

  const redo = useCallback(() => {
    if (histIdxRef.current < historyRef.current.length - 1) restoreAt(histIdxRef.current + 1);
  }, [restoreAt]);

  // تغییر رنگ/جلوه هم ویرایش محسوب می‌شود
  useEffect(() => {
    if (origRef.current) photoDirtyRef.current = true;
  }, [color, preset]);

  // ── بارگذاری عکس ──
  const loadFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        notify('فقط فایل تصویری انتخاب کنید.', 'err');
        return;
      }
      try {
        const c = await loadFileToCanvas(file, 2600);
        origRef.current = c;
        maskRef.current = fullMask(c.width, c.height);
        historyRef.current = [{ orig: cloneCanvas(c), mask: cloneCanvas(c) }];
        histIdxRef.current = 0;
        setDims({ w: c.width, h: c.height });
        setColor({ ...DEFAULT_COLOR });
        setPreset('none');
        setTool('crop');
        setRatio('free');
        setCropRect(maxRectForRatio(c.width, c.height, null));
        setAiErr(null);
        setLastSize(null);
        setEstSize(null);
        photoIdRef.current = null;
        photoDirtyRef.current = true;
        lastExportRef.current = null;
        const f = computeFit(c.width, c.height);
        fitRef.current = f;
        viewDirtyRef.current = false;
        setView(f);
        scheduleCompose();
        force();
        notify('عکس بارگذاری شد ✓');
      } catch (e) {
        notify(e instanceof Error ? e.message : 'خواندن عکس ممکن نشد.', 'err');
      }
    },
    [computeFit, notify, scheduleCompose],
  );

  // ── ادامهٔ ویرایش از تاریخچه ──
  const resumeUsedRef = useRef(onResumeUsed);
  resumeUsedRef.current = onResumeUsed;
  useEffect(() => {
    if (!resumeId) return;
    let alive = true;
    void (async () => {
      const rec = await getPhoto(resumeId);
      if (!alive) return;
      if (!rec) {
        resumeUsedRef.current?.();
        return;
      }
      try {
        const [ob, mb] = await Promise.all([createImageBitmap(rec.origBlob), createImageBitmap(rec.maskBlob)]);
        const orig = createCanvas(ob.width, ob.height);
        ctx2d(orig).drawImage(ob, 0, 0);
        const mask = createCanvas(mb.width, mb.height);
        ctx2d(mask).drawImage(mb, 0, 0);
        ob.close();
        mb.close();
        origRef.current = orig;
        maskRef.current = mask;
        historyRef.current = [{ orig: cloneCanvas(orig), mask: cloneCanvas(mask) }];
        histIdxRef.current = 0;
        photoIdRef.current = rec.id;
        photoDirtyRef.current = false;
        lastExportRef.current = rec.exportBlob ?? null;
        setDims({ w: orig.width, h: orig.height });
        setColor({ ...rec.color });
        setPreset(rec.preset as PresetId);
        if (rec.name) setFileName(rec.name);
        setTool('crop');
        setRatio('free');
        setCropRect(maxRectForRatio(orig.width, orig.height, null));
        setAiErr(null);
        setLastSize(null);
        setEstSize(null);
        const f = computeFit(orig.width, orig.height);
        fitRef.current = f;
        viewDirtyRef.current = false;
        setView(f);
        scheduleCompose();
        force();
        notify('ادامه از تاریخچه ✓');
      } catch {
        notify('باز کردن مورد تاریخچه ممکن نشد.', 'err');
      } finally {
        if (alive) resumeUsedRef.current?.();
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId]);

  // ── ریسایز مرحله ──
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      stageSizeRef.current = { w: r.width, h: r.height };
      setStageSize({ w: r.width, h: r.height });
      if (origRef.current && !viewDirtyRef.current) {
        const f = computeFit(origRef.current.width, origRef.current.height);
        fitRef.current = f;
        setView(f);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [computeFit]);

  // ترکیب تضمینی پس از رندر (مرجع بوم بعد از کامیت React وصل می‌شود)
  useEffect(() => {
    if (hasImage) scheduleCompose();
  }, [dims, hasImage, scheduleCompose]);

  // ── کلیدهای میان‌بر ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  // ── جای‌گذاری از کلیپ‌بورد ──
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of items) {
        if (it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) void loadFile(f);
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadFile]);

  // ── تخمین حجم خروجی (دبنس) ──
  useEffect(() => {
    if (!hasImage || !origRef.current || !maskRef.current) return;
    const orig = origRef.current;
    const mask = maskRef.current;
    setEstBusy(true);
    const t = window.setTimeout(async () => {
      try {
        const maxW = sizeMode === 'orig' ? null : sizeMode === 'custom' ? clamp(customW, 16, 8000) : Number(sizeMode);
        const blob = await renderExport(orig, mask, {
          fmt,
          quality,
          maxW: maxW ? Math.min(maxW, 900) : Math.min(900, orig.width),
          color,
          preset,
        });
        setEstSize(blob.size);
      } catch {
        setEstSize(null);
      } finally {
        setEstBusy(false);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [hasImage, dims, fmt, quality, sizeMode, customW, color, preset]);

  // ── نما: چرخ ماوس ──
  const onWheel = (e: React.WheelEvent) => {
    if (!hasImage) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const v = viewRef.current;
    const ns = clamp(v.scale * Math.exp(-e.deltaY * 0.0016), fitRef.current.scale * 0.4, fitRef.current.scale * 14);
    viewDirtyRef.current = true;
    setView({
      scale: ns,
      x: px - (px - v.x) * (ns / v.scale),
      y: py - (py - v.y) * (ns / v.scale),
    });
  };

  // ── نما: لمس دو انگشت / کشیدن ──
  const screenToImage = (px: number, py: number) => {
    const v = viewRef.current;
    return { x: (px - v.x) / v.scale, y: (py - v.y) / v.scale };
  };

  const stagePointerDown = (e: React.PointerEvent) => {
    if (!hasImage || !origRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    pointersRef.current.set(e.pointerId, { x: px, y: py });
    (e.currentTarget as Element).setPointerCapture(e.pointerId);

    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const mx = (pts[0].x + pts[1].x) / 2;
      const my = (pts[0].y + pts[1].y) / 2;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const v = viewRef.current;
      const imgPt = screenToImage(mx, my);
      pinchRef.current = { ax: imgPt.x, ay: imgPt.y, dist0: Math.max(1, dist), scale0: v.scale };
      panRef.current = null;
      brushRef.current.active = false;
      return;
    }

    const imgPt = screenToImage(px, py);
    const inBounds = imgPt.x >= 0 && imgPt.y >= 0 && imgPt.x < dims.w && imgPt.y < dims.h;

    if (tool === 'bg' && inBounds) {
      if (bgMode === 'wand') {
        const orig = origRef.current;
        const mask = maskRef.current;
        if (orig && mask) {
          const changed = wandErase(mask, orig, Math.floor(imgPt.x), Math.floor(imgPt.y), tolerance);
          if (changed) {
            pushHistory();
            scheduleCompose();
            notify('ناحیه حذف شد ✓');
          } else {
            notify('ناحیهٔ همرنگی پیدا نشد — تحمل را بیشتر کنید.', 'err');
          }
        }
      } else {
        brushRef.current = { active: true, lastX: imgPt.x, lastY: imgPt.y, changed: false };
        strokeModeRef.current = brushMode;
        stampBrush(imgPt.x, imgPt.y);
        brushRef.current.changed = true;
        scheduleCompose();
      }
      return;
    }
    panRef.current = { px, py, vx: view.x, vy: view.y };
    viewDirtyRef.current = true;
  };

  const stagePointerMove = (e: React.PointerEvent) => {
    if (!hasImage) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (pointersRef.current.has(e.pointerId)) pointersRef.current.set(e.pointerId, { x: px, y: py });

    if (pinchRef.current && pointersRef.current.size >= 2) {
      const pts = [...pointersRef.current.values()];
      const mx = (pts[0].x + pts[1].x) / 2;
      const my = (pts[0].y + pts[1].y) / 2;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const p = pinchRef.current;
      const ns = clamp(p.scale0 * (dist / p.dist0), fitRef.current.scale * 0.4, fitRef.current.scale * 14);
      setView({ scale: ns, x: mx - p.ax * ns, y: my - p.ay * ns });
      return;
    }

    if (brushRef.current.active) {
      const imgPt = screenToImage(px, py);
      const b = brushRef.current;
      const dx = imgPt.x - b.lastX;
      const dy = imgPt.y - b.lastY;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(2, brushSize * 0.2);
      const n = Math.min(64, Math.ceil(dist / step));
      for (let i = 1; i <= n; i++) {
        stampBrush(b.lastX + (dx * i) / n, b.lastY + (dy * i) / n);
      }
      if (n > 0) {
        b.lastX = imgPt.x;
        b.lastY = imgPt.y;
        b.changed = true;
        scheduleCompose();
      }
      return;
    }

    if (panRef.current) {
      const p = panRef.current;
      setView((v) => ({ ...v, x: p.vx + (px - p.px), y: p.vy + (py - p.py) }));
    }
  };

  const stagePointerEnd = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    panRef.current = null;
    if (brushRef.current.active) {
      brushRef.current.active = false;
      if (brushRef.current.changed) pushHistory();
      brushRef.current.changed = false;
    }
    // دوبار کلیک/لمس → بازگشت به اندازهٔ صفحه
    const now = Date.now();
    if (now - lastTapRef.current < 300 && pointersRef.current.size === 0) {
      fitView();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  function stampBrush(x: number, y: number) {
    const mask = maskRef.current;
    if (!mask) return;
    const ctx = ctx2d(mask);
    const r = Math.max(2, brushSize / 2);
    const erase = strokeModeRef.current === 'erase';
    ctx.save();
    // حذف: آلفا را صفر می‌کند (نرم) — بازگردانی: آلفا را کامل می‌کند
    if (erase) ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createRadialGradient(x, y, r * 0.55, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── قاب برش ──
  const startCropDrag = (mode: CropMode) => (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!cropRect) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const r0 = { ...cropRect };
    cropDragRef.current = { mode, sx, sy, r0 };
    const move = (ev: PointerEvent) => {
      const d = cropDragRef.current;
      if (!d || !origRef.current) return;
      const s = viewRef.current.scale;
      const dx = (ev.clientX - d.sx) / s;
      const dy = (ev.clientY - d.sy) / s;
      setCropRect(resizeRect(d.mode, d.r0, dx, dy, ratioValue(ratio), origRef.current.width, origRef.current.height));
    };
    const up = () => {
      cropDragRef.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const applyRatio = (id: string) => {
    setRatio(id);
    if (origRef.current) setCropRect(maxRectForRatio(origRef.current.width, origRef.current.height, ratioValue(id)));
  };

  const applyCrop = () => {
    const orig = origRef.current;
    const mask = maskRef.current;
    if (!orig || !mask || !cropRect) return;
    const r = cropRect;
    if (r.w >= orig.width - 1 && r.h >= orig.height - 1 && r.x <= 0 && r.y <= 0) {
      notify('قاب تغییری نکرده است.', 'err');
      return;
    }
    const res = cropPair(orig, mask, r);
    origRef.current = res.orig;
    maskRef.current = res.mask;
    setDims({ w: res.orig.width, h: res.orig.height });
    const f = computeFit(res.orig.width, res.orig.height);
    fitRef.current = f;
    viewDirtyRef.current = false;
    setView(f);
    setCropRect(maxRectForRatio(res.orig.width, res.orig.height, ratioValue(ratio)));
    pushHistory();
    scheduleCompose();
    notify('برش اعمال شد ✓');
  };

  const bakeTransform = (kind: 'rot' | 'fh' | 'fv') => {
    const orig = origRef.current;
    const mask = maskRef.current;
    if (!orig || !mask) return;
    const res = kind === 'rot' ? rotate90Pair(orig, mask) : flipPair(orig, mask, kind === 'fh' ? 'h' : 'v');
    origRef.current = res.orig;
    maskRef.current = res.mask;
    setDims({ w: res.orig.width, h: res.orig.height });
    const f = computeFit(res.orig.width, res.orig.height);
    fitRef.current = f;
    viewDirtyRef.current = false;
    setView(f);
    setCropRect(maxRectForRatio(res.orig.width, res.orig.height, ratioValue(ratio)));
    pushHistory();
    scheduleCompose();
  };

  // ── حذف پس‌زمینه با هوش مصنوعی ──
  const runAI = async () => {
    const orig = origRef.current;
    if (!orig || aiBusy) return;
    setAiErr(null);
    setAiBusy('در حال آماده‌سازی…');
    try {
      const { removeBackground } = await import('@imgly/background-removal');
      const src = await new Promise<Blob>((resolve, reject) => {
        orig.toBlob((b) => (b ? resolve(b) : reject(new Error('ساخت تصویر ناموفق بود.'))), 'image/png');
      });
      const out = await removeBackground(src, {
        progress: (key: string, cur: number, tot: number) => {
          const pct = tot > 0 ? Math.round((cur / tot) * 100) : 0;
          if (key.startsWith('fetch')) setAiBusy(`دریافت مدل هوش مصنوعی… ${pct}%`);
          else if (key.startsWith('compute') || key.startsWith('infer')) setAiBusy(`تحلیل تصویر… ${pct}%`);
          else setAiBusy(`پردازش… ${pct}%`);
        },
      });
      const bmp = await createImageBitmap(out);
      const tmp = createCanvas(bmp.width, bmp.height);
      ctx2d(tmp).drawImage(bmp, 0, 0);
      maskRef.current = maskFromAlpha(tmp);
      bmp.close();
      pushHistory();
      scheduleCompose();
      setAiBusy(null);
      notify('پس‌زمینه حذف شد ✓');
    } catch {
      setAiBusy(null);
      setAiErr('حذف خودکار به اینترنت نیاز دارد. از «جادویی» یا «پاک‌کن» دستی استفاده کنید.');
    }
  };

  const resetMask = () => {
    const orig = origRef.current;
    if (!orig) return;
    maskRef.current = fullMask(orig.width, orig.height);
    pushHistory();
    scheduleCompose();
    notify('ماسک بازنشانی شد ✓');
  };

  const runAutoLevels = () => {
    const orig = origRef.current;
    if (!orig) return;
    autoLevels(orig);
    pushHistory();
    scheduleCompose();
    notify('رنگ‌ها تصحیح شد ✓');
  };

  // ── خروجی ──
  const download = async () => {
    const orig = origRef.current;
    const mask = maskRef.current;
    if (!orig || !mask || exporting) return;
    setExporting(true);
    try {
      const maxW = sizeMode === 'orig' ? null : sizeMode === 'custom' ? clamp(customW, 16, 8000) : Number(sizeMode);
      const blob = await renderExport(orig, mask, { fmt, quality, maxW, color, preset });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(fileName || 'عکس').trim().replace(/[\\/:*?"<>|]+/g, '-')}.${extOf(fmt)}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      lastExportRef.current = blob;
      setLastSize(blob.size);
      notify(`ذخیره شد ✓ — ${bytesLabel(blob.size)}`);
      await persistCurrent();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'تولید خروجی ممکن نشد.', 'err');
    } finally {
      setExporting(false);
    }
  };

  /** خروج از ویرایشگر: اگر تغییری هست، اول در تاریخچه ذخیره می‌شود */
  const leave = () => {
    if (origRef.current && photoDirtyRef.current) {
      void persistCurrent().finally(onMenu);
    } else {
      onMenu();
    }
  };

  // ── درگ‌انداختن فایل ──
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) void loadFile(f);
  };

  // ── رندر ──
  const s = view.scale;
  const rx = cropRect ? cropRect.x * s + view.x : 0;
  const ry = cropRect ? cropRect.y * s + view.y : 0;
  const rw = cropRect ? cropRect.w * s : 0;
  const rh = cropRect ? cropRect.h * s : 0;

  const handles: Array<{ m: CropMode; cx: number; cy: number; cursor: string }> = cropRect
    ? [
        { m: 'nw', cx: rx, cy: ry, cursor: 'nwse-resize' },
        { m: 'n', cx: rx + rw / 2, cy: ry, cursor: 'ns-resize' },
        { m: 'ne', cx: rx + rw, cy: ry, cursor: 'nesw-resize' },
        { m: 'e', cx: rx + rw, cy: ry + rh / 2, cursor: 'ew-resize' },
        { m: 'se', cx: rx + rw, cy: ry + rh, cursor: 'nwse-resize' },
        { m: 's', cx: rx + rw / 2, cy: ry + rh, cursor: 'ns-resize' },
        { m: 'sw', cx: rx, cy: ry + rh, cursor: 'nesw-resize' },
        { m: 'w', cx: rx, cy: ry + rh / 2, cursor: 'ew-resize' },
      ]
    : [];

  const canUndo = histIdxRef.current > 0;
  const canRedo = histIdxRef.current >= 0 && histIdxRef.current < historyRef.current.length - 1;

  const sliderCls = 'w-full accent-lilac-400 cursor-pointer';

  const panel = (
    <div className="flex flex-col h-full min-h-0">
      {/* زبانه‌ها */}
      <div className="flex gap-1 p-2 border-b border-white/10 shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            className={`flex-1 flex flex-col items-center gap-1 rounded-xl py-2.5 text-xs font-black transition ${
              tool === t.id ? 'bg-lilac-600 text-white shadow-soft' : 'bg-white/15 text-white/90 hover:bg-white/25 hover:text-white'
            }`}
          >
            <t.icon className="w-4.5 h-4.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto scroll-thin p-4 space-y-5">
        {/* ── برش ── */}
        {tool === 'crop' && (
          <>
            <div>
              <span className="text-[13px] font-black text-white/75">نسبت تصویر</span>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {RATIOS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => applyRatio(r.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-black transition ${
                      ratio === r.id ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/55 mt-2 leading-5">قاب را بکشید؛ گوشه‌ها و لبه‌ها برای تنظیم دقیق‌اند.</p>

              {cropRect && (
                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5">
                  <span className="text-[13px] font-black text-white/75">اندازهٔ برش</span>
                  <span className="text-sm font-black text-lilac-300 tabular-nums">
                    {Math.round(cropRect.w)} × {Math.round(cropRect.h)} پیکسل
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button className="btn btn-soft !text-white/90 !bg-white/15 !border-white/20 !py-2.5 text-xs hover:!bg-white/25" onClick={() => bakeTransform('rot')}>
                <RotateCw className="w-4 h-4" /> چرخش
              </button>
              <button className="btn btn-soft !text-white/90 !bg-white/15 !border-white/20 !py-2.5 text-xs hover:!bg-white/25" onClick={() => bakeTransform('fh')}>
                <FlipHorizontal className="w-4 h-4" /> آینه
              </button>
              <button className="btn btn-soft !text-white/90 !bg-white/15 !border-white/20 !py-2.5 text-xs hover:!bg-white/25" onClick={() => bakeTransform('fv')}>
                <FlipVertical className="w-4 h-4" /> عمودی
              </button>
            </div>

            <button className="btn btn-primary w-full !py-2.5" onClick={applyCrop}>
              <Crop className="w-4 h-4" /> اعمال برش
            </button>
          </>
        )}

        {/* ── پس‌زمینه ── */}
        {tool === 'bg' && (
          <>
            <div className="rounded-2xl bg-gradient-to-br from-lilac-500/20 to-transparent border border-lilac-400/25 p-3.5">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <Sparkles className="w-4 h-4 text-lilac-300" /> حذف خودکار با هوش مصنوعی
              </div>
              <p className="text-xs text-white/60 mt-1.5 leading-5">
                پس‌زمینه در چند ثانیه تشخیص داده و حذف می‌شود (برای اولین بار دانلود مدل لازم است).
              </p>
              <button className="btn btn-primary w-full mt-3 !py-2.5" onClick={() => void runAI()} disabled={!!aiBusy}>
                {aiBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {aiBusy ? 'در حال انجام…' : 'شروع حذف خودکار'}
              </button>
              {aiBusy && <p className="text-xs text-lilac-200 mt-2 text-center">{aiBusy}</p>}
              {aiErr && <p className="text-xs text-rose-300 mt-2 leading-5">{aiErr}</p>}
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setBgMode('wand')}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
                    bgMode === 'wand' ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                  }`}
                >
                  <Wand2 className="w-4 h-4" /> جادویی
                </button>
                <button
                  onClick={() => setBgMode('brush')}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
                    bgMode === 'brush' ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                  }`}
                >
                  <Eraser className="w-4 h-4" /> دستی
                </button>
              </div>

              {bgMode === 'wand' ? (
                <div>
                  <div className="flex justify-between text-[13px]">
                    <span className="font-black text-white/75">تحمل رنگ</span>
                    <span className="text-lilac-300 font-black">{tolerance}</span>
                  </div>
                  <input type="range" min={4} max={90} value={tolerance} onChange={(e) => setTolerance(+e.target.value)} className={sliderCls} />
                  <p className="text-xs text-white/55 mt-1.5 leading-5">روی پس‌زمینهٔ عکس کلیک کنید تا همان رنگ حذف شود.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setBrushMode('erase')}
                      className={`flex-1 rounded-xl py-2.5 text-xs font-black transition ${
                        brushMode === 'erase' ? 'bg-rose-500/85 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                      }`}
                    >
                      پاک‌کن
                    </button>
                    <button
                      onClick={() => setBrushMode('restore')}
                      className={`flex-1 rounded-xl py-2.5 text-xs font-black transition ${
                        brushMode === 'restore' ? 'bg-emerald-500/85 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                      }`}
                    >
                      بازگردانی
                    </button>
                  </div>
                  <div>
                    <div className="flex justify-between text-[13px]">
                      <span className="font-black text-white/75">اندازهٔ قلم</span>
                      <span className="text-lilac-300 font-black">{brushSize}</span>
                    </div>
                    <input type="range" min={12} max={320} value={brushSize} onChange={(e) => setBrushSize(+e.target.value)} className={sliderCls} />
                    <p className="text-xs text-white/55 mt-1.5 leading-5">روی عکس بکشید؛ با «بازگردانی» هر بخش برگردد.</p>
                  </div>
                </div>
              )}

              <button className="btn btn-soft w-full !bg-white/15 !border-white/20 !text-white/90 !py-2 text-xs hover:!bg-white/25" onClick={resetMask}>
                بازگردانی همهٔ پس‌زمینه
              </button>
            </div>
          </>
        )}

        {/* ── رنگ ── */}
        {tool === 'color' && (
          <>
            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-black text-white/75">روشنایی</span>
                  <span className="text-lilac-300 font-black">{color.b}%</span>
                </div>
                <input type="range" min={40} max={170} value={color.b} onChange={(e) => setColor({ ...color, b: +e.target.value })} className={sliderCls} />
              </div>
              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-black text-white/75">کنتراست</span>
                  <span className="text-lilac-300 font-black">{color.c}%</span>
                </div>
                <input type="range" min={40} max={180} value={color.c} onChange={(e) => setColor({ ...color, c: +e.target.value })} className={sliderCls} />
              </div>
              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-black text-white/75">اشباع رنگ</span>
                  <span className="text-lilac-300 font-black">{color.s}%</span>
                </div>
                <input type="range" min={0} max={220} value={color.s} onChange={(e) => setColor({ ...color, s: +e.target.value })} className={sliderCls} />
              </div>
            </div>

            <div>
              <span className="text-[13px] font-black text-white/75">جلوه‌ها</span>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPreset(p.id)}
                    className={`py-2 rounded-xl text-xs font-black transition ${
                      preset === p.id ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button className="btn btn-soft flex-1 !bg-white/15 !border-white/20 !text-white/90 !py-2 text-xs hover:!bg-white/25" onClick={runAutoLevels}>
                تصحیح خودکار
              </button>
              <button
                className="btn btn-soft flex-1 !bg-white/15 !border-white/20 !text-white/90 !py-2 text-xs hover:!bg-white/25"
                onClick={() => {
                  setColor({ ...DEFAULT_COLOR });
                  setPreset('none');
                }}
                disabled={isDefaultColor(color, preset)}
              >
                بازنشانی رنگ
              </button>
            </div>
            <p className="text-xs text-white/55 leading-5">
              تغییرات رنگ روی خروجی نهایی هم اعمال می‌شوند؛ «تصحیح خودکار» برای عکس‌های تیره یا بی‌کنتراست عالی است.
            </p>
          </>
        )}

        {/* ── خروجی ── */}
        {tool === 'out' && (
          <>
            <div>
              <span className="text-[13px] font-black text-white/75">فرمت فایل</span>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {([
                  ['jpeg', 'JPG'],
                  ['png', 'PNG'],
                  ['webp', 'WebP'],
                ] as const).map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setFmt(v)}
                    className={`py-2.5 rounded-xl text-xs font-black transition ${
                      fmt === v ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {fmt !== 'png' && (
              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="font-black text-white/75">کیفیت و فشرده‌سازی</span>
                  <span className="text-lilac-300 font-black">{Math.round(quality * 100)}٪</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  value={Math.round(quality * 100)}
                  onChange={(e) => setQuality(+e.target.value / 100)}
                  className={sliderCls}
                />
              </div>
            )}

            <div>
              <span className="text-[13px] font-black text-white/75">ابعاد خروجی</span>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {([
                  ['orig', 'اصلی'],
                  ['1280', 'کوچک'],
                  ['1920', 'متوسط'],
                  ['custom', 'سفارشی'],
                ] as const).map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setSizeMode(v)}
                    className={`py-2 rounded-xl text-xs font-black transition ${
                      sizeMode === v ? 'bg-lilac-500 text-white' : 'bg-white/15 text-white/90 hover:bg-white/25'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              {sizeMode === 'custom' && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="number"
                    min={16}
                    max={8000}
                    value={customW}
                    onChange={(e) => setCustomW(+e.target.value || 1600)}
                    className="w-28 bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-lilac-400"
                  />
                  <span className="text-xs text-white/55">پیکسل عرض — ارتفاع خودکار</span>
                </div>
              )}
            </div>

            <label className="block">
              <span className="text-[13px] font-black text-white/75">نام فایل</span>
              <input
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="mt-1.5 w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-lilac-400"
              />
            </label>

            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-center justify-between">
              <span className="text-[13px] font-black text-white/75">حجم تقریبی خروجی</span>
              <span className="text-sm font-black text-lilac-300">
                {estBusy ? <Loader2 className="w-4 h-4 animate-spin inline" /> : estSize != null ? bytesLabel(estSize) : '—'}
              </span>
            </div>
            {lastSize != null && (
              <p className="text-xs text-white/55 text-center">آخرین ذخیره: {bytesLabel(lastSize)}</p>
            )}

            <button className="btn btn-primary w-full !py-3 text-base" onClick={() => void download()} disabled={exporting}>
              {exporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              {exporting ? 'در حال تولید…' : 'دانلود عکس'}
            </button>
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
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-soft shrink-0">
          <ImagePlus className="w-4 h-4 text-white" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg leading-tight text-white truncate">ویرایش عکس‌ها</h1>
        </div>
        <span className="hidden lg:inline text-xs text-white/45 mr-3">برش، پس‌زمینه، رنگ و خروجی — برای گوشی و کامپیوتر</span>
        <div className="ms-auto flex items-center gap-1.5">
          <button
            className="btn btn-soft !px-2.5 !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 disabled:opacity-35"
            title="بازگشت (Ctrl+Z)"
            onClick={undo}
            disabled={!canUndo}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            className="btn btn-soft !px-2.5 !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25 disabled:opacity-35"
            title="بازانجام (Ctrl+Y)"
            onClick={redo}
            disabled={!canRedo}
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ── بدنه ── */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* صحنه */}
        <div
          ref={stageRef}
          className="relative flex-1 min-h-0 overflow-hidden"
          style={{ touchAction: 'none', backgroundImage: hasImage ? `${CHECKER}` : undefined, backgroundSize: hasImage ? '22px 22px' : undefined, backgroundPosition: hasImage ? CHECKER_POS : undefined, backgroundColor: '#14131a' }}
          onPointerDown={stagePointerDown}
          onPointerMove={stagePointerMove}
          onPointerUp={stagePointerEnd}
          onPointerCancel={stagePointerEnd}
          onWheel={onWheel}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          {hasImage && (
            <div
              className="absolute top-0 left-0 origin-top-left will-change-transform"
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
            >
              <canvas
                ref={displayRef}
                className="block"
                style={{ filter: filterCss || undefined, boxShadow: '0 10px 60px rgba(0,0,0,.55)' }}
              />
            </div>
          )}

          {/* قاب برش */}
          {hasImage && tool === 'crop' && cropRect && (
            <div ref={overlayRef} className="absolute inset-0" style={{ touchAction: 'none' }}>
              <div className="absolute bg-black/55 pointer-events-none" style={{ left: 0, top: 0, right: 0, height: Math.max(0, ry) }} />
              <div className="absolute bg-black/55 pointer-events-none" style={{ left: 0, top: ry + rh, right: 0, bottom: 0 }} />
              <div className="absolute bg-black/55 pointer-events-none" style={{ left: 0, top: ry, width: Math.max(0, rx), height: rh }} />
              <div className="absolute bg-black/55 pointer-events-none" style={{ left: rx + rw, top: ry, right: 0, height: rh }} />
              <div
                className="absolute border-2 border-white/90 cursor-move"
                style={{ left: rx, top: ry, width: rw, height: rh, boxShadow: '0 0 0 1px rgba(0,0,0,.45)' }}
                onPointerDown={startCropDrag('move')}
              >
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute bg-white/30" style={{ left: '33.33%', top: 0, bottom: 0, width: 1 }} />
                  <div className="absolute bg-white/30" style={{ left: '66.66%', top: 0, bottom: 0, width: 1 }} />
                  <div className="absolute bg-white/30" style={{ top: '33.33%', left: 0, right: 0, height: 1 }} />
                  <div className="absolute bg-white/30" style={{ top: '66.66%', left: 0, right: 0, height: 1 }} />
                </div>
              </div>
              {handles.map((h) => (
                <div
                  key={h.m}
                  className="absolute w-3.5 h-3.5 -ml-[7px] -mt-[7px] bg-white rounded-[3px] border border-black/40 hover:scale-125 transition-transform"
                  style={{ left: h.cx, top: h.cy, cursor: h.cursor, touchAction: 'none' }}
                  onPointerDown={startCropDrag(h.m)}
                />
              ))}
            </div>
          )}

          {/* حالت خالی */}
          {!hasImage && (
            <div className="absolute inset-0 flex items-center justify-center p-6" onPointerDown={undefined}>
              <div className="w-full max-w-md rounded-3xl border-2 border-dashed border-lilac-400/40 bg-lilac-500/10 backdrop-blur-sm p-8 text-center animate-slide-up">
                <span className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-pop">
                  <ImagePlus className="w-8 h-8 text-white" />
                </span>
                <h2 className="mt-4 font-display text-2xl text-white">عکس خود را انتخاب کنید</h2>
                <p className="mt-2 text-sm text-white/55 leading-6">
                  عکس را اینجا بکشید و رها کنید، از کلیپ‌بورد جای‌گذاری کنید (Ctrl+V) یا از دستگاه انتخاب کنید.
                  <br />
                  JPG، PNG و WebP پشتیبانی می‌شود.
                </p>
                <button className="btn btn-primary mt-5 !py-3 !px-8" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="w-5 h-5" /> انتخاب عکس
                </button>
              </div>
            </div>
          )}

          {/* کنترل‌های نما */}
          {hasImage && (
            <div className="absolute bottom-3 left-3 flex flex-col gap-1.5">
              <button
                className="w-9 h-9 rounded-xl bg-black/60 backdrop-blur border border-white/15 text-white flex items-center justify-center hover:bg-black/80 transition"
                title="بزرگ‌نمایی"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  const v = viewRef.current;
                  const ns = clamp(v.scale * 1.3, fitRef.current.scale * 0.4, fitRef.current.scale * 14);
                  viewDirtyRef.current = true;
                  const st = stageSizeRef.current;
                  setView({ scale: ns, x: st.w / 2 - ((st.w / 2 - v.x) * ns) / v.scale, y: st.h / 2 - ((st.h / 2 - v.y) * ns) / v.scale });
                }}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                className="w-9 h-9 rounded-xl bg-black/60 backdrop-blur border border-white/15 text-white flex items-center justify-center hover:bg-black/80 transition"
                title="کوچک‌نمایی"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  const v = viewRef.current;
                  const ns = clamp(v.scale / 1.3, fitRef.current.scale * 0.4, fitRef.current.scale * 14);
                  viewDirtyRef.current = true;
                  const st = stageSizeRef.current;
                  setView({ scale: ns, x: st.w / 2 - ((st.w / 2 - v.x) * ns) / v.scale, y: st.h / 2 - ((st.h / 2 - v.y) * ns) / v.scale });
                }}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                className="w-9 h-9 rounded-xl bg-black/60 backdrop-blur border border-white/15 text-white flex items-center justify-center hover:bg-black/80 transition"
                title="اندازهٔ صفحه"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={fitView}
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* نشانگر بارگذاری AI */}
          {aiBusy && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/75 backdrop-blur border border-lilac-400/40 text-white text-xs font-black rounded-full px-4 py-2 shadow-pop">
              <Loader2 className="w-4 h-4 animate-spin text-lilac-300" />
              {aiBusy}
            </div>
          )}

          {/* راهنمای ابزار فعال */}
          {hasImage && (
            <div className="absolute bottom-3 right-3 text-xs text-white/75 bg-black/55 backdrop-blur rounded-full px-3.5 py-1.5 border border-white/10 pointer-events-none">
              {tool === 'crop'
                ? 'قاب را بکشید • دو انگشت = بزرگ‌نمایی'
                : tool === 'bg'
                  ? bgMode === 'wand'
                    ? 'روی پس‌زمینه کلیک کنید'
                    : brushMode === 'erase'
                      ? 'برای حذف بکشید'
                      : 'برای بازگردانی بکشید'
                  : tool === 'color'
                    ? 'تغییرات فوری روی عکس'
                    : 'فرمت و کیفیت را تنظیم کنید'}
            </div>
          )}
        </div>

        {/* پنل ابزار (زیر صحنه در موبایل، کنار آن در دسکتاپ) */}
        <aside className="shrink-0 bg-[#16131f] border-t lg:border-t-0 lg:border-s border-white/10 h-[44vh] lg:h-auto lg:w-[330px] max-h-full">
          {panel}
        </aside>
      </div>

      {/* ورودی فایل پنهان */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadFile(f);
          e.target.value = '';
        }}
      />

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
