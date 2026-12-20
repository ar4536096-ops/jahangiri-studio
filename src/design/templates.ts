// مدل داده و قالب‌های آمادهٔ «کانوا نسخهٔ ایرانی»

export type Align = 'right' | 'center' | 'left';
export type FontKey = 'vazir' | 'lalezar' | 'nastaliq';
export type ShapeKind = 'rect' | 'ellipse' | 'triangle' | 'star' | 'line';

export interface TextEl {
  id: string;
  kind: 'text';
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  opacity: number;
  visible: boolean;
  text: string;
  font: FontKey;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  align: Align;
  shadow: boolean;
  shadowColor: string;
}

export interface ShapeEl {
  id: string;
  kind: 'shape';
  shape: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  opacity: number;
  visible: boolean;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
}

export interface ImageEl {
  id: string;
  kind: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  opacity: number;
  visible: boolean;
  src: string;
}

export type El = TextEl | ShapeEl | ImageEl;

export type Bg =
  | { type: 'solid'; color: string }
  | { type: 'gradient'; c1: string; c2: string; angle: number }
  | { type: 'image'; src: string };

export interface Design {
  w: number;
  h: number;
  bg: Bg;
  els: El[];
}

export const FONT_FAMILY: Record<FontKey, string> = {
  vazir: "'Vazirmatn', 'Segoe UI Emoji', sans-serif",
  lalezar: "'Lalezar', 'Vazirmatn', 'Segoe UI Emoji', sans-serif",
  nastaliq: "'Noto Nastaliq Urdu', 'Vazirmatn', serif",
};

export const FONT_LABEL: Record<FontKey, string> = {
  vazir: 'وزیر',
  lalezar: 'لاله‌زار',
  nastaliq: 'نستعلیق',
};

export const SHAPE_LABEL: Record<ShapeKind, string> = {
  rect: 'مستطیل',
  ellipse: 'دایره',
  triangle: 'مثلث',
  star: 'ستاره',
  line: 'خط',
};

export function nid(): string {
  return `el${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function blankDesign(): Design {
  return {
    w: 1080,
    h: 1080,
    bg: { type: 'gradient', c1: '#a78bfa', c2: '#f0abfc', angle: 150 },
    els: [],
  };
}

const tx = (
  id: string,
  x: number,
  y: number,
  w: number,
  size: number,
  text: string,
  extra: Partial<TextEl> = {},
): TextEl => ({
  id,
  kind: 'text',
  x,
  y,
  w,
  h: size * 1.4,
  rot: 0,
  opacity: 1,
  visible: true,
  text,
  font: 'vazir',
  size,
  color: '#ffffff',
  bold: true,
  italic: false,
  align: 'center',
  shadow: false,
  shadowColor: 'rgba(0,0,0,0.45)',
  ...extra,
});

const sh = (
  id: string,
  shape: ShapeKind,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  extra: Partial<ShapeEl> = {},
): ShapeEl => ({
  id,
  kind: 'shape',
  shape,
  x,
  y,
  w,
  h,
  rot: 0,
  opacity: 1,
  visible: true,
  fill,
  stroke: 'rgba(0,0,0,0)',
  strokeWidth: 0,
  radius: 0,
  ...extra,
});

const em = (id: string, x: number, y: number, size: number, text: string, extra: Partial<TextEl> = {}): TextEl =>
  tx(id, x, y, size * 2.2, size, text, { bold: false, align: 'center', font: 'vazir', ...extra });

export interface TemplateDef {
  key: string;
  name: string;
  w: number;
  h: number;
  bg: Bg;
  els: El[];
}

export const TEMPLATES: TemplateDef[] = [
  {
    key: 'sale',
    name: 'پست فروش ویژه',
    w: 1080,
    h: 1080,
    bg: { type: 'gradient', c1: '#f97316', c2: '#db2777', angle: 135 },
    els: [
      sh('s1', 'rect', 90, 110, 420, 130, '#ffffff', { radius: 65 }),
      tx('t1', 90, 132, 420, 62, 'تخفیف ویژه', { color: '#e11d48' }),
      tx('t2', 70, 330, 940, 150, 'تا ۵۰٪ تخفیف'),
      tx('t3', 70, 590, 940, 52, 'فقط تا پایان این هفته', { color: '#fff7ed', bold: false }),
      em('e1', 740, 760, 170, '🎁'),
      em('e2', 130, 780, 150, '✨'),
    ],
  },
  {
    key: 'birthday',
    name: 'استوری تولد',
    w: 1080,
    h: 1920,
    bg: { type: 'gradient', c1: '#7c3aed', c2: '#db2777', angle: 160 },
    els: [
      sh('s1', 'star', 110, 300, 150, 150, '#fbbf24', { opacity: 0.95 }),
      sh('s2', 'star', 830, 380, 120, 120, '#f472b6', { opacity: 0.9 }),
      sh('s3', 'star', 150, 1520, 130, 130, '#a78bfa', { opacity: 0.9 }),
      em('e1', 360, 520, 280, '🎂'),
      tx('t1', 70, 900, 940, 150, 'تولدت مبارک!', { font: 'lalezar', bold: false }),
      tx('t2', 70, 1170, 940, 52, 'سال خوبی داشته باشی 🌟', { color: '#fce7f3', bold: false }),
      tx('t3', 70, 1330, 940, 44, '۱۵ اسفند', { color: '#fde68a', bold: false }),
    ],
  },
  {
    key: 'invite',
    name: 'کارت دعوت',
    w: 1080,
    h: 1350,
    bg: { type: 'solid', color: '#0f172a' },
    els: [
      sh('s1', 'rect', 70, 70, 940, 1210, 'rgba(0,0,0,0)', { stroke: '#d4af37', strokeWidth: 4 }),
      tx('t1', 70, 260, 940, 96, 'دعوت‌نامه', { font: 'nastaliq', color: '#d4af37', bold: false }),
      tx('t2', 70, 540, 940, 64, 'جشن فارغ‌التحصیلی'),
      tx('t3', 70, 690, 940, 40, 'پنجشنبه ۲۵ اسفند — ساعت ۱۸', { color: '#cbd5e1', bold: false }),
      em('e1', 360, 850, 180, '🎓'),
      tx('t4', 70, 1120, 940, 36, 'دبستان جهانگیری', { color: '#94a3b8', bold: false }),
    ],
  },
  {
    key: 'banner',
    name: 'بنر تخفیف',
    w: 1200,
    h: 628,
    bg: { type: 'gradient', c1: '#059669', c2: '#34d399', angle: 120 },
    els: [
      sh('s1', 'ellipse', 50, 110, 300, 300, '#ffffff', { opacity: 0.18 }),
      sh('s2', 'ellipse', 210, 370, 170, 170, '#ffffff', { opacity: 0.15 }),
      tx('t1', 430, 130, 700, 100, 'فروش بهاره', { align: 'right' }),
      tx('t2', 430, 320, 700, 46, 'تا ۷۰٪ + ارسال رایگان', { color: '#ecfdf5', bold: false, align: 'right' }),
      sh('s3', 'rect', 920, 440, 210, 90, '#fbbf24', { radius: 45 }),
      tx('t3', 920, 458, 210, 44, 'همین امروز', { color: '#134e4a', align: 'center' }),
    ],
  },
  {
    key: 'quote',
    name: 'پست نقل‌قول',
    w: 1080,
    h: 1080,
    bg: { type: 'solid', color: '#fff7ed' },
    els: [
      tx('t0', 80, 40, 260, 200, '«', { color: '#f59e0b', align: 'left', bold: true }),
      tx('t1', 90, 330, 900, 88, 'آموزش، کلید پیشرفت است.', { color: '#7c2d12', align: 'right' }),
      sh('s1', 'line', 690, 660, 300, 6, '#f59e0b', { stroke: '#f59e0b', strokeWidth: 6 }),
      tx('t2', 90, 700, 900, 40, '— تیم جهانگیری', { color: '#b45309', bold: false, align: 'right' }),
      em('e1', 100, 810, 160, '📚', { align: 'left' }),
    ],
  },
  {
    key: 'school',
    name: 'اطلاعیه مدرسه',
    w: 1080,
    h: 1080,
    bg: { type: 'solid', color: '#ffffff' },
    els: [
      sh('s1', 'rect', 0, 0, 1080, 230, '#1d4ed8'),
      tx('t1', 320, 72, 700, 60, 'اطلاعیه مدرسه', { align: 'right' }),
      tx('t2', 90, 370, 900, 46, 'جلسه اولیا و مربیان روز چهارشنبه ساعت ۱۶ در سالن اصلی برگزار می‌شود.', {
        color: '#0f172a',
        align: 'right',
        bold: false,
      }),
      tx('t3', 90, 660, 900, 40, 'حضور والدین محترم الزامی است.', { color: '#1d4ed8', align: 'right' }),
      em('e1', 850, 820, 150, '🔔'),
      sh('s2', 'rect', 0, 980, 1080, 100, '#eff6ff'),
      tx('t4', 90, 1004, 900, 36, 'دبستان جهانگیری', { color: '#1d4ed8', align: 'center', bold: false }),
    ],
  },
  {
    key: 'intro',
    name: 'استوری معرفی پیج',
    w: 1080,
    h: 1920,
    bg: { type: 'gradient', c1: '#312e81', c2: '#0ea5e9', angle: 170 },
    els: [
      tx('t1', 70, 700, 940, 130, 'سلام! 👋'),
      tx('t2', 70, 950, 940, 60, 'آموزش را ساده و جذاب می‌کنیم', { color: '#e0f2fe' }),
      tx('t3', 70, 1110, 940, 46, 'فرمول‌ها، نکات و تست‌های طلایی', { color: '#bae6fd', bold: false }),
      sh('s1', 'rect', 240, 1320, 600, 140, '#fbbf24', { radius: 70 }),
      tx('t4', 240, 1352, 600, 52, 'همین حالا دنبال کن!', { color: '#1e293b', align: 'center' }),
      em('e1', 360, 1560, 180, '🚀'),
    ],
  },
  {
    key: 'blank',
    name: 'طرح خالی',
    w: 1080,
    h: 1080,
    bg: { type: 'solid', color: '#ffffff' },
    els: [],
  },
];

export const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'مربع اینستاگرام — ۱۰۸۰×۱۰۸۰', w: 1080, h: 1080 },
  { label: 'استوری و ریلز — ۱۰۸۰×۱۹۲۰', w: 1080, h: 1920 },
  { label: 'پست ۴:۵ — ۱۰۸۰×۱۳۵۰', w: 1080, h: 1350 },
  { label: 'بنر وب — ۱۲۰۰×۶۲۸', w: 1200, h: 628 },
  { label: 'پست افقی — ۱۲۰۰×۹۰۰', w: 1200, h: 900 },
];
