/**
 * عملیات تصویری خالص ویرایشگر عکس — بدون وابستگی به React
 * ماتریس رنگ دقیقاً هم‌ارز فیلترهای CSS است تا پیش‌نمایش و خروجی یکی باشند.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ColorParams {
  b: number; // روشنایی٪
  c: number; // کنتراست٪
  s: number; // اشباع٪
}

export type PresetId = 'none' | 'bw' | 'warm' | 'cold' | 'vintage' | 'pop';

export const DEFAULT_COLOR: ColorParams = { b: 100, c: 100, s: 100 };

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas در این مرورگر پشتیبانی نمی‌شود.');
  return ctx;
}

export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = createCanvas(src.width, src.height);
  ctx2d(c).drawImage(src, 0, 0);
  return c;
}

/** ترکیب: تصویر اصلی × ماسک (سفید=نگه‌داشته، سیاه=حذف‌شده) */
export function composeInto(target: HTMLCanvasElement, orig: HTMLCanvasElement, mask: HTMLCanvasElement): void {
  const ctx = ctx2d(target);
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(orig, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}

/** ماسک کاملاً سفید و اوپاک (همهٔ پیکسل‌ها نگه‌داشته می‌شوند — شفافیت = حذف) */
export function fullMask(w: number, h: number): HTMLCanvasElement {
  const c = createCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  return c;
}

/** ساخت ماسک از کانال شفافیت یک تصویر (آلفا > ۱۲۷ ← سفید) */
export function maskFromAlpha(img: HTMLCanvasElement): HTMLCanvasElement {
  const c = createCanvas(img.width, img.height);
  const ictx = ctx2d(img);
  const id = ictx.getImageData(0, 0, img.width, img.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] > 127 ? 255 : 0;
    d[i] = 255;
    d[i + 1] = 255;
    d[i + 2] = 255;
    d[i + 3] = a;
  }
  ctx2d(c).putImageData(id, 0, 0);
  return c;
}

// ────────────────────────────── رنگ (ماتریس هم‌ارز CSS) ──────────────────────────────

type Mat = number[]; // ۳×۴ ردیف‌به‌ردیف

function mulMat(a: Mat, b: Mat): Mat {
  const out = new Array(12).fill(0);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 3; k++) v += a[r * 4 + k] * b[k * 4 + c];
      v += c === 3 ? a[r * 4 + 3] : 0;
      out[r * 4 + c] = v;
    }
  }
  return out;
}

const IDENT: Mat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

function mBrightness(v: number): Mat {
  return [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
}

function mContrast(v: number): Mat {
  const o = 0.5 - 0.5 * v;
  return [v, 0, 0, o, 0, v, 0, o, 0, 0, v, o];
}

function mSaturate(v: number): Mat {
  const sr = 0.213 + 0.787 * v;
  const sg = 0.715 - 0.715 * v;
  const sb = 0.072 - 0.072 * v;
  const r = 0.213 - 0.213 * v;
  const g = 0.715 + 0.285 * v;
  const b = 0.072 - 0.072 * v;
  const rr = 0.213 - 0.213 * v;
  const gg = 0.715 - 0.715 * v;
  const bb = 0.072 + 0.928 * v;
  return [sr, sg, sb, 0, r, g, b, 0, rr, gg, bb, 0];
}

function mSepia(v: number): Mat {
  const s = v;
  return [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0,
  ];
}

function mHueRotate(deg: number): Mat {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0,
  ];
}

const PRESET_OPS: Record<PresetId, Mat[]> = {
  none: [],
  bw: [mSaturate(0)],
  warm: [mSepia(0.3), mSaturate(1.4), mBrightness(1.02)],
  cold: [mSepia(0.22), mHueRotate(180), mSaturate(1.25)],
  vintage: [mSepia(0.45), mContrast(0.92), mBrightness(1.05), mSaturate(0.85)],
  pop: [mContrast(1.15), mSaturate(1.3)],
};

/** ماتریس نهایی = پیش‌نمایش CSS با همان ترتیب عملگرها */
export function buildColorMatrix(p: ColorParams, preset: PresetId): Mat {
  let m = IDENT;
  if (p.b !== 100) m = mulMat(mBrightness(p.b / 100), m);
  if (p.c !== 100) m = mulMat(mContrast(p.c / 100), m);
  if (p.s !== 100) m = mulMat(mSaturate(p.s / 100), m);
  for (const op of PRESET_OPS[preset]) m = mulMat(op, m);
  return m;
}

export function isDefaultColor(p: ColorParams, preset: PresetId): boolean {
  return p.b === 100 && p.c === 100 && p.s === 100 && preset === 'none';
}

/** رشتهٔ CSS برای پیش‌نمایش زنده (GPU) — دقیقاً هم‌ارز ماتریس بالا */
export function cssFilter(p: ColorParams, preset: PresetId): string {
  const parts: string[] = [];
  if (p.b !== 100) parts.push(`brightness(${p.b / 100})`);
  if (p.c !== 100) parts.push(`contrast(${p.c / 100})`);
  if (p.s !== 100) parts.push(`saturate(${p.s / 100})`);
  switch (preset) {
    case 'bw': parts.push('saturate(0)'); break;
    case 'warm': parts.push('sepia(0.3)', 'saturate(1.4)', 'brightness(1.02)'); break;
    case 'cold': parts.push('sepia(0.22)', 'hue-rotate(180deg)', 'saturate(1.25)'); break;
    case 'vintage': parts.push('sepia(0.45)', 'contrast(0.92)', 'brightness(1.05)', 'saturate(0.85)'); break;
    case 'pop': parts.push('contrast(1.15)', 'saturate(1.3)'); break;
  }
  return parts.join(' ');
}

export function applyMatrixInPlace(img: ImageData, m: Mat): void {
  const d = img.data;
  const [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11] = m;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    d[i] = clamp8(m0 * r + m1 * g + m2 * b + m3 * 255);
    d[i + 1] = clamp8(m4 * r + m5 * g + m6 * b + m7 * 255);
    d[i + 2] = clamp8(m8 * r + m9 * g + m10 * b + m11 * 255);
  }
}

function clamp8(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

// ────────────────────────────── جادویی (تشخیص پس‌زمینه) ──────────────────────────────

/**
 * حذف ناحیهٔ همرنگ نقطهٔ کلیک‌شده با تحمل‌پذیری + نرم‌کردن لبه
 * @returns true اگر چیزی تغییر کرد
 */
export function wandErase(
  mask: HTMLCanvasElement,
  orig: HTMLCanvasElement,
  sx: number,
  sy: number,
  tolerance: number,
): boolean {
  const w = orig.width;
  const h = orig.height;
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return false;
  const od = ctx2d(orig).getImageData(0, 0, w, h).data;
  const mctx = ctx2d(mask);
  const md = mctx.getImageData(0, 0, w, h);
  const mv = md.data;

  const si = (sy * w + sx) * 4;
  const sr = od[si], sg = od[si + 1], sb = od[si + 2];
  const thr = (tolerance / 100) * 441.673; // √(255²×۳)

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;
  let minX = sx, maxX = sx, minY = sy, maxY = sy;
  let count = 0;

  while (sp > 0) {
    const i = stack[--sp];
    if (visited[i]) continue;
    visited[i] = 1;
    const p = i * 4;
    if (mv[p + 3] === 0) {
      // از قبل حذف‌شده — عبور کن تا نواحی مجاور هم بررسی شوند
    } else {
      const dr = od[p] - sr, dg = od[p + 1] - sg, db = od[p + 2] - sb;
      if (od[p + 3] < 8 || Math.sqrt(dr * dr + dg * dg + db * db) > thr) continue;
      mv[p + 3] = 0;
      count++;
      const x = i % w;
      const y = (i / w) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const x = i % w;
    const y = (i / w) | 0;
    if (x > 0 && !visited[i - 1]) stack[sp++] = i - 1;
    if (x < w - 1 && !visited[i + 1]) stack[sp++] = i + 1;
    if (y > 0 && !visited[i - w]) stack[sp++] = i - w;
    if (y < h - 1 && !visited[i + w]) stack[sp++] = i + w;
  }

  if (count === 0) return false;
  mctx.putImageData(md, 0, 0);
  featherMask(mask, { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }, 2);
  return true;
}

/** نرم‌کردن لبهٔ ناحیهٔ تغییریافته (جعبهٔ متحرک ۳×۳ روی کانال‌های رنگی ماسک) */
export function featherMask(mask: HTMLCanvasElement, bbox: Rect, radius: number): void {
  const w = mask.width;
  const h = mask.height;
  const ctx = ctx2d(mask);
  const x0 = Math.max(0, bbox.x - radius - 1);
  const y0 = Math.max(0, bbox.y - radius - 1);
  const x1 = Math.min(w - 1, bbox.x + bbox.w + radius);
  const y1 = Math.min(h - 1, bbox.y + bbox.h + radius);
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw <= 0 || bh <= 0) return;
  const src = ctx.getImageData(x0, y0, bw, bh);
  const dst = ctx.createImageData(bw, bh);
  const s = src.data;
  const d = dst.data;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      let acc = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= bh) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= bw) continue;
          acc += s[(yy * bw + xx) * 4 + 3];
          n++;
        }
      }
      const v = Math.round(acc / n);
      const i = (y * bw + x) * 4;
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
      d[i + 3] = v;
    }
  }
  ctx.putImageData(dst, x0, y0);
}

// ────────────────────────────── تصحیح خودکار ──────────────────────────────

/** کشش هیستوگرام (۰٫۴٪ تا ۹۹٫۶٪) — درون‌جا روی تصویر اصلی */
export function autoLevels(canvas: HTMLCanvasElement): void {
  const ctx = ctx2d(canvas);
  const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = id.data;
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  const total = d.length / 4;
  for (let i = 0; i < d.length; i += 4) {
    hist[0][d[i]]++;
    hist[1][d[i + 1]]++;
    hist[2][d[i + 2]]++;
  }
  const lut = [new Uint8Array(256), new Uint8Array(256), new Uint8Array(256)];
  for (let ch = 0; ch < 3; ch++) {
    const loCount = total * 0.004;
    let lo = 0;
    let hi = 255;
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[ch][v];
      if (acc > loCount) { lo = v; break; }
    }
    acc = 0;
    for (let v = 255; v >= 0; v--) {
      acc += hist[ch][v];
      if (acc > loCount) { hi = v; break; }
    }
    if (hi - lo < 16) {
      for (let v = 0; v < 256; v++) lut[ch][v] = v;
      continue;
    }
    const gain = 255 / (hi - lo);
    for (let v = 0; v < 256; v++) {
      const nv = Math.round((v - lo) * gain);
      lut[ch][v] = nv < 0 ? 0 : nv > 255 ? 255 : nv;
    }
  }
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[0][d[i]];
    d[i + 1] = lut[1][d[i + 1]];
    d[i + 2] = lut[2][d[i + 2]];
  }
  ctx.putImageData(id, 0, 0);
}

// ────────────────────────────── bake ها ──────────────────────────────

export function cropPair(
  orig: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  r: Rect,
): { orig: HTMLCanvasElement; mask: HTMLCanvasElement } {
  const x = Math.max(0, Math.round(r.x));
  const y = Math.max(0, Math.round(r.y));
  const w = Math.min(orig.width - x, Math.round(r.w));
  const h = Math.min(orig.height - y, Math.round(r.h));
  const o = createCanvas(w, h);
  ctx2d(o).drawImage(orig, x, y, w, h, 0, 0, w, h);
  const m = createCanvas(w, h);
  ctx2d(m).drawImage(mask, x, y, w, h, 0, 0, w, h);
  return { orig: o, mask: m };
}

export function rotate90Pair(
  orig: HTMLCanvasElement,
  mask: HTMLCanvasElement,
): { orig: HTMLCanvasElement; mask: HTMLCanvasElement } {
  const o = createCanvas(orig.height, orig.width);
  const oc = ctx2d(o);
  oc.translate(o.width, 0);
  oc.rotate(Math.PI / 2);
  oc.drawImage(orig, 0, 0);
  const m = createCanvas(mask.height, mask.width);
  const mc = ctx2d(m);
  mc.translate(m.width, 0);
  mc.rotate(Math.PI / 2);
  mc.drawImage(mask, 0, 0);
  return { orig: o, mask: m };
}

export function flipPair(
  orig: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  axis: 'h' | 'v',
): { orig: HTMLCanvasElement; mask: HTMLCanvasElement } {
  const o = createCanvas(orig.width, orig.height);
  const oc = ctx2d(o);
  if (axis === 'h') {
    oc.translate(o.width, 0);
    oc.scale(-1, 1);
  } else {
    oc.translate(0, o.height);
    oc.scale(1, -1);
  }
  oc.drawImage(orig, 0, 0);
  const m = createCanvas(mask.width, mask.height);
  const mc = ctx2d(m);
  if (axis === 'h') {
    mc.translate(m.width, 0);
    mc.scale(-1, 1);
  } else {
    mc.translate(0, m.height);
    mc.scale(1, -1);
  }
  mc.drawImage(mask, 0, 0);
  return { orig: o, mask: m };
}

// ────────────────────────────── خروجی ──────────────────────────────

export interface ExportOpts {
  fmt: 'jpeg' | 'png' | 'webp';
  quality: number;
  maxW: number | null;
  color: ColorParams;
  preset: PresetId;
}

const MIME: Record<ExportOpts['fmt'], string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function extOf(fmt: ExportOpts['fmt']): string {
  return fmt === 'jpeg' ? 'jpg' : fmt;
}

/** کوچک‌سازی پلکانی باکیفیت (نیمه‌کردن تدریجی تا رسیدن به هدف) */
function resizeHighQuality(src: HTMLCanvasElement, targetW: number): HTMLCanvasElement {
  let cur = src;
  while (cur.width >= targetW * 2 && targetW > 0) {
    const next = createCanvas(Math.round(cur.width / 2), Math.round(cur.height / 2));
    const ctx = ctx2d(next);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
  }
  const out = createCanvas(targetW, Math.max(1, Math.round((src.height * targetW) / src.width)));
  const ctx = ctx2d(out);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cur, 0, 0, out.width, out.height);
  return out;
}

/** خط لولهٔ کامل خروجی: ترکیب × ماسک ← کوچک‌سازی ← رنگ ← فایل */
export async function renderExport(
  orig: HTMLCanvasElement,
  mask: HTMLCanvasElement,
  opts: ExportOpts,
): Promise<Blob> {
  const comp = createCanvas(orig.width, orig.height);
  composeInto(comp, orig, mask);
  let step = comp;
  if (opts.maxW && opts.maxW < comp.width) step = resizeHighQuality(comp, opts.maxW);
  if (!isDefaultColor(opts.color, opts.preset)) {
    const ctx = ctx2d(step);
    const id = ctx.getImageData(0, 0, step.width, step.height);
    applyMatrixInPlace(id, buildColorMatrix(opts.color, opts.preset));
    ctx.putImageData(id, 0, 0);
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    step.toBlob(resolve, MIME[opts.fmt], opts.fmt === 'png' ? undefined : opts.quality),
  );
  if (!blob) throw new Error('تولید فایل ممکن نشد — فرمت دیگری را امتحان کنید.');
  return blob;
}

export function bytesLabel(n: number): string {
  if (n < 1024) return `${n} بایت`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} کیلوبایت`;
  return `${(n / (1024 * 1024)).toFixed(1)} مگابایت`;
}

/** بارگذاری فایل → بوم کاری با حداکثر بعد مشخص (کاهش اندازهٔ خودکار) */
export async function loadFileToCanvas(file: File, maxDim = 2600): Promise<HTMLCanvasElement> {
  let bmp: ImageBitmap | HTMLImageElement;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bmp = await new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('فایل تصویری قابل خواندن نیست.'));
      };
      img.src = url;
    });
  }
  const iw = 'naturalWidth' in bmp ? bmp.naturalWidth || bmp.width : bmp.width;
  const ih = 'naturalHeight' in bmp ? bmp.naturalHeight || bmp.height : bmp.height;
  if (!iw || !ih) throw new Error('ابعاد تصویر نامعتبر است.');
  const scale = Math.min(1, maxDim / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * scale));
  const h = Math.max(1, Math.round(ih * scale));
  const c = createCanvas(w, h);
  const ctx = ctx2d(c);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp as CanvasImageSource, 0, 0, w, h);
  if ('close' in bmp) bmp.close();
  return c;
}

/** نسبت ابعاد از برچسب‌های قاب برش */
export function ratioValue(r: string): number | null {
  switch (r) {
    case '1:1': return 1;
    case '4:5': return 4 / 5;
    case '3:2': return 3 / 2;
    case '16:9': return 16 / 9;
    case '9:16': return 9 / 16;
    case 'a4': return 210 / 297;
    default: return null;
  }
}

/** حداکثر مستطیل نسبت‌دار داخل تصویر */
export function maxRectForRatio(w: number, h: number, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, w, h };
  let rw = w;
  let rh = rw / ratio;
  if (rh > h) {
    rh = h;
    rw = rh * ratio;
  }
  return { x: Math.round((w - rw) / 2), y: Math.round((h - rh) / 2), w: Math.round(rw), h: Math.round(rh) };
}
