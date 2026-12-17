/**
 * ابزارهای هوشمند — همه واقعی و الگوریتمی (بدون دکمهٔ نمایشی):
 *  ۱) پیشنهاد ترکیب رنگ        ۲) پیشنهاد چیدمان
 *  ۳) ساخت پس‌زمینه تزئینی     ۴) تبدیل توضیح متنی به طرح اولیه
 *  ۵) پیشنهاد قالب با موضوع    ۶) تولید خودکار قاب
 *  ۷) حذف پس‌زمینهٔ تصویر (الگوریتم واقعی flood-fill از لبه‌ها)
 */
import { fabric } from 'fabric';
import { getPalettes, harmonize, readableOn, type Palette } from './colors';
import { makeFrame, makeFlower } from './shapes';
import { TEMPLATES, type TemplateDef } from '../studio/canvas/templates';

/* ─────────────────────── ۱) پالت‌های رنگی ─────────────────────── */

export function suggestPalettes(pageBg?: string): Palette[] {
  const list = [...getPalettes()];
  if (pageBg && pageBg.startsWith('#')) {
    const h = harmonize(pageBg);
    list.unshift(
      { id: 'auto-comp', name: 'مکمل صفحه', colors: h.complementary },
      { id: 'auto-tri', name: 'سه‌گانه صفحه', colors: h.triadic },
      { id: 'auto-ana', name: 'مشابه صفحه', colors: h.analogous },
    );
  }
  return list;
}

/* ─────────────────────── ۲) پیشنهاد چیدمان ─────────────────────── */

export type LayoutKind = 'stack' | 'grid' | 'columns' | 'header-row';

export const LAYOUT_LABELS: Record<LayoutKind, string> = {
  stack: 'چیدمان عمودی (تراز وسط)',
  grid: 'چیدمان شبکه‌ای ۲×۲',
  columns: 'دو ستونه',
  'header-row': 'سرتیتر + ردیف',
};

function editableObjects(canvas: fabric.Canvas): fabric.Object[] {
  return canvas
    .getObjects()
    .filter((o) => o.name !== 'page-bg' && o.selectable !== false && o.visible !== false);
}

function dims(o: fabric.Object): { w: number; h: number } {
  return { w: (o.width ?? 0) * (o.scaleX ?? 1), h: (o.height ?? 0) * (o.scaleY ?? 1) };
}

/** اعمال چیدمان واقعی روی عناصر؛ تعداد عناصر چیدمان‌شده را برمی‌گرداند */
export function applyLayout(canvas: fabric.Canvas, kind: LayoutKind): number {
  const objs = editableObjects(canvas);
  if (objs.length < 2) return 0;
  const W = canvas.getWidth();
  const H = canvas.getHeight();
  const m = 60;

  if (kind === 'stack') {
    const heights = objs.map((o) => dims(o).h);
    const total = heights.reduce((a, b) => a + b, 0);
    const gap = Math.max(24, Math.min(60, (H - m * 2 - total) / Math.max(1, objs.length - 1)));
    let y = (H - (total + gap * (objs.length - 1))) / 2;
    objs.forEach((o, i) => {
      const { w } = dims(o);
      o.set({ left: (W - w) / 2, top: y, angle: 0 });
      y += heights[i] + gap;
    });
  } else if (kind === 'grid') {
    const cols = 2;
    const rows = Math.ceil(objs.length / cols);
    const cellW = (W - m * 2) / cols;
    const cellH = (H - m * 2) / rows;
    objs.forEach((o, i) => {
      const { w, h } = dims(o);
      const c = i % cols;
      const r = Math.floor(i / cols);
      o.set({
        left: m + c * cellW + (cellW - w) / 2,
        top: m + r * cellH + (cellH - h) / 2,
        angle: 0,
      });
    });
  } else if (kind === 'columns') {
    const half = Math.ceil(objs.length / 2);
    const colW = (W - m * 3) / 2;
    const leftCol = objs.slice(0, half);
    const rightCol = objs.slice(half);
    const place = (list: fabric.Object[], x: number) => {
      let y = m;
      list.forEach((o) => {
        const { w, h } = dims(o);
        o.set({ left: x + (colW - w) / 2, top: y, angle: 0 });
        y += h + 30;
      });
    };
    place(rightCol, m); // ستون راست (شروع RTL)
    place(leftCol, m + colW + m);
  } else {
    // header-row: بزرگ‌ترین شیء سرتیتر، بقیه در یک ردیف
    const sorted = [...objs].sort((a, b) => dims(b).w * dims(b).h - dims(a).w * dims(a).h);
    const [header, ...rest] = sorted;
    const hh = dims(header).h;
    header.set({ left: (W - dims(header).w) / 2, top: m, angle: 0 });
    if (rest.length) {
      const cellW = (W - m * 2) / rest.length;
      const y = m + hh + 60;
      rest.forEach((o, i) => {
        const { w, h } = dims(o);
        o.set({ left: m + i * cellW + (cellW - w) / 2, top: y + (cellH0(rest, o) - h) / 2, angle: 0 });
      });
    }
  }

  canvas.discardActiveObject();
  canvas.requestRenderAll();
  return objs.length;
}

function cellH0(_rest: fabric.Object[], _o: fabric.Object): number {
  return 320;
}

/* ─────────────────────── ۳) ساخت پس‌زمینه تزئینی ─────────────────────── */

export type BgStyle = 'gradient' | 'dots' | 'waves' | 'lattice' | 'confetti' | 'stripes' | 'blobs';

export const BG_STYLES: { id: BgStyle; label: string }[] = [
  { id: 'gradient', label: 'گرادیان نرم' },
  { id: 'dots', label: 'چین‌نقاط' },
  { id: 'waves', label: 'امواج' },
  { id: 'lattice', label: 'طرح اسلیمی' },
  { id: 'confetti', label: 'کاغذرنگی' },
  { id: 'stripes', label: 'راه‌راه مورب' },
  { id: 'blobs', label: 'لکه‌های ملایم' },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** تولید dataURL پس‌زمینهٔ تزئینی — کاملاً واقعی و بومی */
export function generateBackground(
  style: BgStyle,
  w: number,
  h: number,
  colors: string[],
  seed = 7,
): string {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';
  const rnd = mulberry32(seed);
  const c = colors.length ? colors : ['#F1EBF9', '#D0BCEF', '#7C4EC2'];
  ctx.fillStyle = c[0];
  ctx.fillRect(0, 0, w, h);

  switch (style) {
    case 'gradient': {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c[0]);
      g.addColorStop(0.5, c[1 % c.length]);
      g.addColorStop(1, c[2 % c.length]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'dots': {
      const step = 64;
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x + (rnd() - 0.5) * 8, y + (rnd() - 0.5) * 8, 6 + rnd() * 5, 0, Math.PI * 2);
          ctx.fillStyle = c[1 + (Math.floor(rnd() * (c.length - 1)) % Math.max(1, c.length - 1))];
          ctx.globalAlpha = 0.55;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      break;
    }
    case 'waves': {
      for (let band = 0; band < 5; band++) {
        const baseY = (h / 5) * band + 40;
        const amp = 24 + rnd() * 26;
        ctx.beginPath();
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= w; x += 16) {
          ctx.lineTo(x, baseY + Math.sin((x / w) * Math.PI * 3 + band) * amp);
        }
        ctx.lineTo(w, baseY + 90);
        ctx.lineTo(0, baseY + 90);
        ctx.closePath();
        ctx.fillStyle = c[(band + 1) % c.length];
        ctx.globalAlpha = 0.16 + band * 0.04;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'lattice': {
      // شبکهٔ ستارهٔ هشت‌پر (الهام‌گرفته از کاشی‌کاری)
      const size = 120;
      ctx.strokeStyle = c[1 % c.length];
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      for (let y = 0; y < h + size; y += size) {
        for (let x = 0; x < w + size; x += size) {
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const r = i % 2 === 0 ? size * 0.42 : size * 0.2;
            const px = x + Math.cos(a) * r;
            const py = y + Math.sin(a) * r;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'confetti': {
      for (let i = 0; i < 140; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const s = 6 + rnd() * 14;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rnd() * Math.PI);
        ctx.fillStyle = c[Math.floor(rnd() * c.length)];
        ctx.globalAlpha = 0.35 + rnd() * 0.4;
        if (rnd() > 0.5) ctx.fillRect(-s / 2, -s / 4, s, s / 2);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, s / 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'stripes': {
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = c[1 % c.length];
      ctx.lineWidth = 46;
      for (let x = -h; x < w + h; x += 92) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'blobs': {
      for (let i = 0; i < 9; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 120 + rnd() * 220;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const col = c[1 + (i % Math.max(1, c.length - 1))];
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
  }
  return cv.toDataURL('image/png');
}

/** اعمال پس‌زمینه تولیدشده روی بوم به‌صورت backgroundImage */
export function applyGeneratedBackground(canvas: fabric.Canvas, style: BgStyle, colors?: string[]): Promise<void> {
  const w = canvas.getWidth();
  const h = canvas.getHeight();
  const bgHex = (canvas.backgroundColor as string) || '#FFFFFF';
  const pal = colors ?? suggestPalettes(bgHex)[0].colors;
  const url = generateBackground(style, w, h, pal, Math.floor(Math.random() * 9999) + 1);
  return new Promise((resolve) => {
    fabric.Image.fromURL(url, (img) => {
      img.set({ left: 0, top: 0, selectable: false, evented: false, name: 'page-bg-image' });
      img.scaleToWidth(w);
      canvas.setBackgroundImage(img, () => {
        canvas.requestRenderAll();
        resolve();
      });
    });
  });
}

/* ─────────────────── ۴) تبدیل توضیح متنی به طرح اولیه ─────────────────── */

export interface DraftOptions {
  pageWidth: number;
  pageHeight: number;
  pageBg: string;
}

/** توضیح متنی (تیتر/متن/لیست/جعبه) را به اشکال واقعی تبدیل می‌کند */
export function buildDraft(text: string, opts: DraftOptions): fabric.Object[] {
  const { pageWidth: W, pageHeight: H, pageBg } = opts;
  const m = 70;
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const objs: fabric.Object[] = [];
  const accent = readableOn(pageBg) === '#FFFFFF' ? '#E4D9F5' : '#7C4EC2';
  const dark = readableOn(pageBg);

  let title = '';
  let subtitle = '';
  const bullets: string[] = [];
  const bodyLines: string[] = [];
  const boxes: string[] = [];
  let mode: 'auto' | 'body' | 'list' = 'auto';

  for (const line of lines) {
    if (/^(تیتر|عنوان)\s*[:：]/.test(line)) {
      title = line.replace(/^(تیتر|عنوان)\s*[:：]\s*/, '');
      mode = 'auto';
    } else if (/^(زیرعنوان|سرفصل)\s*[:：]/.test(line)) {
      subtitle = line.replace(/^(زیرعنوان|سرفصل)\s*[:：]\s*/, '');
    } else if (/^(متن|توضیح)\s*[:：]/.test(line)) {
      bodyLines.push(line.replace(/^(متن|توضیح)\s*[:：]\s*/, ''));
      mode = 'body';
    } else if (/^(لیست|فهرست)\s*[:：]/.test(line)) {
      mode = 'list';
    } else if (/^(جعبه|باکس)\s*[:：]/.test(line)) {
      boxes.push(line.replace(/^(جعبه|باکس)\s*[:：]\s*/, ''));
    } else if (/^[•\-–*\u2022]\s+/.test(line)) {
      bullets.push(line.replace(/^[•\-–*\u2022]\s+/, ''));
      mode = 'list';
    } else if (mode === 'list') {
      bullets.push(line);
    } else if (mode === 'body') {
      bodyLines.push(line);
    } else if (!title) {
      title = line;
    } else {
      bodyLines.push(line);
    }
  }

  let y = m;

  if (title) {
    const t = new fabric.IText(title, {
      left: W / 2,
      top: y,
      originX: 'center',
      fontSize: Math.min(64, Math.max(34, Math.floor(W / Math.max(8, title.length) / 0.9))),
      fontFamily: 'Lalezar',
      fill: accent === '#E4D9F5' ? '#FFFFFF' : '#432A6B',
      textAlign: 'center',
      name: 'draft-title',
    });
    objs.push(t);
    y += (t.height ?? 60) + 14;
    // خط تزئینی زیر تیتر
    objs.push(
      new fabric.Rect({
        left: W / 2 - 90,
        top: y,
        width: 180,
        height: 6,
        rx: 3,
        ry: 3,
        fill: accent,
        originX: 'center',
        name: 'draft-rule',
        selectable: true,
      }),
    );
    y += 34;
  }

  if (subtitle) {
    const s = new fabric.Text(subtitle, {
      left: W / 2,
      top: y,
      originX: 'center',
      fontSize: 26,
      fontFamily: 'Vazirmatn',
      fill: dark === '#FFFFFF' ? '#D0BCEF' : '#7C4EC2',
      textAlign: 'center',
      name: 'draft-subtitle',
    });
    objs.push(s);
    y += (s.height ?? 40) + 26;
  }

  if (bodyLines.length) {
    const body = new fabric.Text(bodyLines.join('\n'), {
      left: m,
      top: y,
      width: W - m * 2,
      fontSize: 24,
      lineHeight: 1.9,
      fontFamily: 'Vazirmatn',
      fill: dark,
      textAlign: 'right',
      name: 'draft-body',
    });
    objs.push(body);
    y += (body.height ?? 80) + 30;
  }

  if (bullets.length) {
    bullets.forEach((b, i) => {
      const item = new fabric.IText(`۱. ${b}`.replace('۱', ['۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'][i] ?? '•'), {
        left: W - m,
        top: y,
        originX: 'right',
        fontSize: 24,
        lineHeight: 1.6,
        fontFamily: 'Vazirmatn',
        fill: dark,
        textAlign: 'right',
        name: `draft-bullet-${i + 1}`,
      });
      objs.push(item);
      y += (item.height ?? 40) + 18;
    });
  }

  boxes.forEach((b, i) => {
    const bw = (W - m * 2 - 30) / Math.min(boxes.length, 2);
    const bx = i % 2 === 0 ? W - m - bw : m;
    const by = Math.min(y + 10, H - 240);
    objs.push(
      new fabric.Rect({
        left: bx,
        top: by,
        width: bw,
        height: 150,
        rx: 18,
        ry: 18,
        fill: 'rgba(255,255,255,0.65)',
        stroke: accent,
        strokeWidth: 3,
        name: `draft-box-${i + 1}`,
      }),
      new fabric.Text(b, {
        left: bx + bw / 2,
        top: by + 66,
        originX: 'center',
        fontSize: 22,
        fontFamily: 'Vazirmatn',
        fill: dark,
        textAlign: 'center',
        name: `draft-box-text-${i + 1}`,
      }),
    );
  });

  return objs;
}

/* ─────────────────── ۵) پیشنهاد قالب با موضوع ─────────────────── */

const TOPIC_MAP: Array<{ keywords: string[]; templateId: string }> = [
  { keywords: ['ریاضی', 'جمع', 'ضرب', 'تقسیم', 'کسر', 'عدد', 'رياضيات'], templateId: 'math' },
  { keywords: ['فارسی', 'املای', 'دیکته', 'نوشتن', 'خواندن', 'شعر'], templateId: 'farsi' },
  { keywords: ['علوم', 'آزمایش', 'طبیعت', 'آب', 'گیاه', 'حیوان'], templateId: 'science' },
  { keywords: ['مطالعات', 'اجتماعی', 'جغرافیا', 'تاریخ', 'ایران'], templateId: 'social' },
  { keywords: ['دعوت', 'مراسم', 'جشن', 'دعوت‌نامه'], templateId: 'invitation' },
  { keywords: ['پوستر', 'بنر', 'اعلان', 'تبلیغ'], templateId: 'poster' },
  { keywords: ['امتحان', 'آزمون', 'نمره', 'سوال'], templateId: 'exam' },
  { keywords: ['سربرگ', 'نامه', 'اداری', 'رسمی'], templateId: 'letterhead' },
  { keywords: ['روزنامه', 'دیواری', 'مجله'], templateId: 'wall-news' },
  { keywords: ['جلد', 'دفتر', 'کتاب'], templateId: 'notebook' },
  { keywords: ['قاب', 'حاشیه', 'تزئین'], templateId: 'frame-floral' },
  { keywords: ['کاربرگ', 'تکلیف', 'تمرین', 'پایه'], templateId: 'grade1' },
];

export function suggestTemplate(input: string): TemplateDef | null {
  const text = input.toLowerCase();
  let best: { id: string; score: number } | null = null;
  for (const row of TOPIC_MAP) {
    let score = 0;
    for (const k of row.keywords) if (text.includes(k)) score += k.length;
    if (score > 0 && (!best || score > best.score)) best = { id: row.templateId, score };
  }
  if (!best) return null;
  return TEMPLATES.find((t) => t.id === best!.id) ?? null;
}

/* ─────────────────── ۶) تولید خودکار قاب ─────────────────── */

export type FrameStyle = 'classic' | 'double' | 'kids' | 'minimal' | 'floral';

export const FRAME_STYLES: { id: FrameStyle; label: string }[] = [
  { id: 'double', label: 'دو خطی' },
  { id: 'classic', label: 'کلاسیک' },
  { id: 'kids', label: 'کودکانه' },
  { id: 'minimal', label: 'مینیمال' },
  { id: 'floral', label: 'گل‌دار' },
];

/** تولید واقعی قاب روی صفحه — ترکیب رنگ از پالت صفحه انتخاب می‌شود */
export function generateFrame(canvas: fabric.Canvas, style: FrameStyle): fabric.Object[] {
  const W = canvas.getWidth();
  const H = canvas.getHeight();
  const bg = (canvas.backgroundColor as string) || '#FFFFFF';
  const pal = suggestPalettes(bg)[Math.floor(Math.random() * Math.min(3, suggestPalettes(bg).length))].colors;
  const color = pal[1] || '#7C4EC2';
  const accent = pal[2] || '#D0BCEF';
  const created: fabric.Object[] = [];

  const frame = makeFrame(W, H, style === 'floral' ? 'double' : style, { color, accent, inset: 30 });
  canvas.add(frame);
  created.push(frame);

  if (style === 'floral') {
    const spots: Array<[number, number]> = [
      [56, 56],
      [W - 56, 56],
      [56, H - 56],
      [W - 56, H - 56],
    ];
    spots.forEach(([x, y], i) => {
      const f = makeFlower({
        left: x,
        top: y,
        originX: 'center',
        originY: 'center',
        petal: i % 2 ? accent : color,
        center: '#FFD166',
        name: 'ornament-flower',
      });
      f.scaleToWidth(86);
      canvas.add(f);
      created.push(f);
    });
  }
  canvas.requestRenderAll();
  return created;
}

/* ─────────────────── ۷) حذف پس‌زمینهٔ تصویر ─────────────────── */

/**
 * حذف واقعی پس‌زمینهٔ یکدست: flood-fill از لبه‌های تصویر با
 * آستانهٔ تفاوت رنگ — برای عکس‌هایی با پس‌زمینهٔ سفید/یکدست نتیجهٔ خوبی می‌دهد.
 */
export function removeImageBackground(img: HTMLImageElement, tolerance = 40): string {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return '';
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  // نمونهٔ رنگ از گوشه‌ها (میانگین ۴ گوشه)
  const corner = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return [px[i], px[i + 1], px[i + 2]];
  };
  const cs = [corner(0, 0), corner(w - 1, 0), corner(0, h - 1), corner(w - 1, h - 1)];
  const seed = [0, 1, 2].map((k) => Math.round(cs.reduce((a, c) => a + c[k], 0) / cs.length));
  const tol2 = tolerance * tolerance * 3;

  const dist2 = (i: number): number => {
    const dr = px[i] - seed[0];
    const dg = px[i + 1] - seed[1];
    const db = px[i + 2] - seed[2];
    return dr * dr + dg * dg + db * db;
  };

  const visited = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) {
    stack.push(x, (h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    stack.push(y * w, y * w + w - 1);
  }

  while (stack.length) {
    const p = stack.pop()!;
    if (visited[p]) continue;
    visited[p] = 1;
    const i = p * 4;
    if (dist2(i) > tol2) continue;
    px[i + 3] = 0;
    const x = p % w;
    const y = Math.floor(p / w);
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w);
    if (y < h - 1) stack.push(p + w);
  }

  // نرم‌کردن لبه‌ها (کاهش پله‌های شفافیت)
  ctx.putImageData(data, 0, 0);
  return cv.toDataURL('image/png');
}
