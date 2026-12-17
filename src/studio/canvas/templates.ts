/**
 * کتابخانهٔ ۲۷ قالب آمادهٔ JAHANGIRI STUDIO
 * هر قالب یک تابع واقعی است که اشکال و متون قابل ویرایش می‌سازد؛
 * پیش‌نمایش با رندر واقعی همان تابع تولید می‌شود (نه تصویر ثابت).
 */
import { fabric } from 'fabric';
import { makeFrame, makeFlower, makeStar, makeHeart, makeLeaf, makeClock, makePlaceValueTable } from '../../lib/shapes';

export const PAGE_W = 794;
export const PAGE_H = 1123;

export type TemplateCategory =
  | 'grade'
  | 'subject'
  | 'wall'
  | 'frame'
  | 'formal'
  | 'poster'
  | 'stationery';

export interface TemplateDef {
  id: string;
  name: string;
  category: TemplateCategory;
  tags: string[];
  build: (canvas: fabric.Canvas | fabric.StaticCanvas) => void;
}

export const TEMPLATE_CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'grade', label: 'کاربرگ‌های ابتدایی' },
  { id: 'subject', label: 'برگه‌های درسی' },
  { id: 'wall', label: 'روزنامه‌دیواری' },
  { id: 'frame', label: 'قاب‌ها و حاشیه‌ها' },
  { id: 'formal', label: 'رسمی و مدرسه' },
  { id: 'poster', label: 'پوستر' },
  { id: 'stationery', label: 'جلد، سربرگ، دعوت‌نامه' },
];

/* ─────────────────────── ابزارهای داخلی ─────────────────────── */

type Align = 'right' | 'center' | 'left';

interface TextOpts {
  x: number;
  y: number;
  size?: number;
  font?: string;
  color?: string;
  align?: Align;
  width?: number;
  weight?: string;
  lineH?: number;
  name?: string;
  angle?: number;
}

function T(text: string, o: TextOpts): fabric.IText {
  return new fabric.IText(text, {
    left: o.x,
    top: o.y,
    originX: o.align === 'center' ? 'center' : o.align === 'left' ? 'left' : 'right',
    originY: 'top',
    fontSize: o.size ?? 24,
    fontFamily: o.font ?? 'Vazirmatn',
    fill: o.color ?? '#14121A',
    textAlign: o.align ?? 'right',
    width: o.width,
    lineHeight: o.lineH ?? 1.5,
    fontWeight: o.weight ?? 'normal',
    angle: o.angle ?? 0,
    name: o.name ?? 'text',
    direction: 'rtl',
  } as fabric.ITextOptions);
}

function R(x: number, y: number, w: number, h: number, opts: Partial<fabric.IRectOptions> = {}): fabric.Rect {
  return new fabric.Rect({
    left: x,
    top: y,
    width: w,
    height: h,
    fill: 'transparent',
    stroke: '#7C4EC2',
    strokeWidth: 3,
    ...opts,
  });
}

function L(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  opts: Partial<fabric.ILineOptions> = {},
): fabric.Line {
  return new fabric.Line([x1, y1, x2, y2], {
    stroke: '#8D99AE',
    strokeWidth: 2,
    ...opts,
  } as fabric.ILineOptions);
}

/** خطوط تحریری (نوشتن روی خط) */
function writeLines(
  x1: number,
  y: number,
  x2: number,
  count: number,
  gap = 52,
  color = '#B797E5',
): fabric.Line[] {
  const out: fabric.Line[] = [];
  for (let i = 0; i < count; i++) {
    out.push(
      L(x1, y + i * gap, x2, y + i * gap, {
        stroke: color,
        strokeWidth: 2,
        strokeDashArray: [2, 8],
        strokeLineCap: 'round',
        name: 'write-line',
        selectable: true,
      }),
    );
  }
  return out;
}

function addAll(canvas: fabric.Canvas | fabric.StaticCanvas, objs: fabric.Object[]): void {
  objs.forEach((o) => canvas.add(o));
}

/** سرتیتر نواری برای برگه‌ها */
function headerBar(
  title: string,
  color = '#7C4EC2',
  subtitle = '',
): fabric.Object[] {
  const objs: fabric.Object[] = [
    R(40, 36, PAGE_W - 80, 92, {
      fill: color,
      stroke: '',
      rx: 18,
      ry: 18,
      name: 'header-band',
      selectable: true,
    }),
    T(title, {
      x: PAGE_W / 2,
      y: 60,
      size: 42,
      font: 'Lalezar',
      color: '#FFFFFF',
      align: 'center',
      name: 'header-title',
    }),
  ];
  if (subtitle) {
    objs.push(
      T(subtitle, {
        x: PAGE_W / 2,
        y: 112,
        size: 18,
        color: '#FFFFFF',
        align: 'center',
        name: 'header-subtitle',
      }),
    );
  }
  return objs;
}

function nameDateRow(y = 156): fabric.Object[] {
  return [
    T('نام و نام خانوادگی:', { x: PAGE_W - 56, y, size: 20, name: 'label-name' }),
    L(PAGE_W - 290, y + 30, PAGE_W - 56, y + 30, { stroke: '#14121A', strokeWidth: 2, name: 'line-name' }),
    T('تاریخ:', { x: 340, y, size: 20, name: 'label-date' }),
    L(56, y + 30, 340, y + 30, { stroke: '#14121A', strokeWidth: 2, name: 'line-date' }),
  ];
}

function footer(text = 'JAHANGIRI STUDIO — استودیو جهانگیری', color = '#8D99AE'): fabric.Object[] {
  return [
    L(56, PAGE_H - 66, PAGE_W - 56, PAGE_H - 66, { stroke: color, strokeWidth: 1.5, name: 'footer-rule' }),
    T(text, {
      x: PAGE_W / 2,
      y: PAGE_H - 54,
      size: 15,
      color,
      align: 'center',
      name: 'footer-text',
    }),
  ];
}

function scoreBox(label = 'نمره'): fabric.Object[] {
  return [
    R(56, PAGE_H - 170, 130, 84, { rx: 12, ry: 12, stroke: '#EF6461', strokeWidth: 3, fill: '#FFF5F5', name: 'score-box' }),
    T(label, { x: 121, y: PAGE_H - 158, size: 18, align: 'center', color: '#EF6461', name: 'score-label' }),
    L(76, PAGE_H - 108, 166, PAGE_H - 108, { stroke: '#EF6461', strokeWidth: 2, name: 'score-line' }),
  ];
}

/* ─────────────────────── ۲۷ قالب ─────────────────────── */

export const TEMPLATES: TemplateDef[] = [
  /* ۱–۶: کاربرگ‌های پایه‌های اول تا ششم */
  {
    id: 'grade1',
    name: 'کاربرگ پایه اول',
    category: 'grade',
    tags: ['کاربرگ', 'پایه اول', 'الفبا', 'نوشتن'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      addAll(c, [
        ...headerBar('کاربرگ پایه اول', '#7C4EC2', 'تمرین حروف نوشتاری'),
        ...nameDateRow(),
        T('حروف زیر را خط‌چین کنید و بنویسید:', { x: PAGE_W - 56, y: 232, size: 22, name: 'hint' }),
        ...writeLines(PAGE_W - 56, 300, 56, 4, 74),
        T('ا   ب   پ   ت   ث   ج   چ', {
          x: PAGE_W / 2,
          y: 306,
          size: 40,
          font: 'Vazirmatn',
          color: '#B797E5',
          align: 'center',
          name: 'trace-letters',
        }),
        ...writeLines(PAGE_W - 56, 600, 56, 3, 74),
        T('کلمه‌های امروز:', { x: PAGE_W - 56, y: 836, size: 22, name: 'hint2' }),
        ...['سـ__ـلـ__ـام', 'کـ__ـتـ__ـاب', 'مـ__ـدرسـ__ـه'].map((w, i) =>
          T(w, {
            x: PAGE_W - 90 - i * 232,
            y: 886,
            size: 30,
            color: '#432A6B',
            name: `word-${i + 1}`,
          }),
        ),
        ...scoreBox('نمره'),
        ...footer(),
      ]);
    },
  },
  {
    id: 'grade2',
    name: 'کاربرگ پایه دوم',
    category: 'grade',
    tags: ['کاربرگ', 'پایه دوم', 'کلمه‌سازی'],
    build: (c) => {
      c.backgroundColor = '#FDF9FF';
      addAll(c, [
        ...headerBar('کاربرگ پایه دوم', '#9B6FD8', 'کلمه‌سازی با حروف جابه‌جا'),
        ...nameDateRow(),
        T('با حروف داده‌شده، سه کلمه بسازید:', { x: PAGE_W - 56, y: 232, size: 22, name: 'hint' }),
        ...[0, 1, 2].flatMap((row) => {
          const y = 286 + row * 160;
          const letters = ['ت', 'ب', 'ا', 'م', 'د', 'ر', 'س', 'ک'][row * 3];
          const objs: fabric.Object[] = [
            T(`الف: ${letters}`, { x: PAGE_W - 56, y, size: 24, color: '#523285', name: `r${row}` }),
          ];
          for (let col = 0; col < 3; col++) {
            const x = PAGE_W - 56 - (col + 1) * 226;
            objs.push(
              R(x, y + 44, 210, 78, { rx: 12, ry: 12, stroke: '#D0BCEF', strokeWidth: 3, fill: '#FFFFFF', name: `cell-${row}-${col}` }),
              T(`${row + 1}-${col + 1}`, { x: x + 105, y: y + 70, size: 18, align: 'center', color: '#B797E5', name: `num-${row}-${col}` }),
            );
          }
          return objs;
        }),
        ...footer(),
      ]);
    },
  },
  {
    id: 'grade3',
    name: 'کاربرگ پایه سوم',
    category: 'grade',
    tags: ['کاربرگ', 'پایه سوم', 'خواندن', 'درک مطلب'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      addAll(c, [
        ...headerBar('کاربرگ پایه سوم', '#457B9D', 'خواندن و درک مطلب'),
        ...nameDateRow(),
        T('متن کوتاه را بخوانید:', { x: PAGE_W - 56, y: 232, size: 22, color: '#1D3557', name: 'hint' }),
        R(56, 268, PAGE_W - 112, 190, { rx: 14, ry: 14, stroke: '#A8DADC', strokeWidth: 3, fill: '#F1FAEE', name: 'passage-box' }),
        T(
          'بهار آمد و باغ سبز شد. پرنده‌ها روی شاخه‌ها آواز خواندند.\nبچه‌ها در حیاط مدرسه بازی کردند و گل‌ها شکفتند.\nما هم هر روز به مدرسه می‌رویم و چیزهای تازه یاد می‌گیریم.',
          {
            x: PAGE_W - 84,
            y: 296,
            size: 22,
            width: PAGE_W - 168,
            lineH: 1.9,
            color: '#1D3557',
            name: 'passage',
          },
        ),
        T('به پرسش‌ها پاسخ دهید:', { x: PAGE_W - 56, y: 494, size: 22, color: '#1D3557', name: 'hint2' }),
        ...[1, 2, 3].flatMap((n) => [
          T(`${n}.`, { x: PAGE_W - 56, y: 536 + (n - 1) * 130, size: 24, weight: 'bold', name: `q${n}` }),
          ...writeLines(PAGE_W - 90, 576 + (n - 1) * 130, 56, 2, 44, '#A8DADC'),
        ]),
        ...footer(),
      ]);
    },
  },
  {
    id: 'grade4',
    name: 'کاربرگ پایه چهارم',
    category: 'grade',
    tags: ['کاربرگ', 'پایه چهارم', 'جای خالی'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      addAll(c, [
        ...headerBar('کاربرگ پایه چهارم', '#2D6A4F', 'جای خالی را کامل کنید'),
        ...nameDateRow(),
        T('کلمهٔ مناسب را بنویسید:', { x: PAGE_W - 56, y: 232, size: 22, color: '#2D6A4F', name: 'hint' }),
        ...[
          'خورشید در آسمان می‌درخشد.',
          'ما در فصل بهار لباس نازک می‌پوشیم.',
          'کتابخانه پر از ............ است.',
          'پرنده‌ها برای مهاجرت بال می‌زنند.',
          'آب دریا ............ و شور است.',
        ].flatMap((s, i) => {
          const y = 288 + i * 96;
          return [
            T(`${i + 1}. ${s}`, { x: PAGE_W - 56, y, size: 24, color: '#1B4332', name: `s${i}` }),
            ...writeLines(PAGE_W - 90, y + 48, 56, 1, 44, '#74C69D'),
          ];
        }),
        ...footer(),
      ]);
    },
  },
  {
    id: 'grade5',
    name: 'کاربرگ پایه پنجم',
    category: 'grade',
    tags: ['کاربرگ', 'پایه پنجم', 'جدول', 'تطبیق'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const colW = (PAGE_W - 112) / 3;
      addAll(c, [
        ...headerBar('کاربرگ پایه پنجم', '#E63946', 'جدول تطبیق'),
        ...nameDateRow(),
        T('هر ستون را با ستون مرتبط وصل کنید:', { x: PAGE_W - 56, y: 232, size: 22, color: '#E63946', name: 'hint' }),
        R(56, 274, PAGE_W - 112, 420, { rx: 12, ry: 12, stroke: '#2B2D42', strokeWidth: 3, fill: '#EDF2F4', name: 'table' }),
        L(56 + colW, 274, 56 + colW, 694, { stroke: '#2B2D42', strokeWidth: 2, name: 'v1' }),
        L(56 + colW * 2, 274, 56 + colW * 2, 694, { stroke: '#2B2D42', strokeWidth: 2, name: 'v2' }),
        L(56, 414, PAGE_W - 56, 414, { stroke: '#2B2D42', strokeWidth: 2, name: 'h1' }),
        L(56, 554, PAGE_W - 56, 554, { stroke: '#2B2D42', strokeWidth: 2, name: 'h2' }),
        T('پایتخت', { x: 56 + colW / 2, y: 316, size: 24, align: 'center', weight: 'bold', name: 'th1' }),
        T('کشور', { x: 56 + colW * 1.5, y: 316, size: 24, align: 'center', weight: 'bold', name: 'th2' }),
        T('پرچم', { x: 56 + colW * 2.5, y: 316, size: 24, align: 'center', weight: 'bold', name: 'th3' }),
        ...['تهران', 'لندن', 'پاریس', 'توکیو', 'سیدنی'].flatMap((city, i) => {
          const y = 446 + (i % 3) * 140 + Math.floor(i / 3) * 0;
          const col = i < 3 ? 0 : 1;
          const row = i < 3 ? i : i - 3;
          const cx = 56 + colW * (col + 0.5);
          const yy = 446 + row * 140;
          return [
            T(city, { x: cx, y: yy, size: 24, align: 'center', color: '#1D3557', name: `cell-t${i}` }),
            col === 0
              ? T(['ایران', 'انگلستان', 'فرانسه'][row] ?? '', {
                  x: 56 + colW * 1.5,
                  y: yy,
                  size: 24,
                  align: 'center',
                  color: '#E63946',
                  name: `cell-c${i}`,
                })
              : T(['ژاپن', 'استرالیا'][row] ?? '', {
                  x: 56 + colW * 2.5,
                  y: yy,
                  size: 24,
                  align: 'center',
                  color: '#E63946',
                  name: `cell-c${i}`,
                }),
          ];
        }),
        T('پاسخ خط‌به‌خط بنویسید:', { x: PAGE_W - 56, y: 730, size: 22, name: 'hint2' }),
        ...writeLines(PAGE_W - 56, 800, 56, 4, 56, '#F4A261'),
        ...footer(),
      ]);
    },
  },
  {
    id: 'grade6',
    name: 'کاربرگ پایه ششم',
    category: 'grade',
    tags: ['کاربرگ', 'پایه ششم', 'حل مسئله'],
    build: (c) => {
      c.backgroundColor = '#FDF9FF';
      addAll(c, [
        ...headerBar('کاربرگ پایه ششم', '#432A6B', 'حل مسئله و استدلال'),
        ...nameDateRow(),
        ...[1, 2, 3].flatMap((n) => {
          const y = 240 + (n - 1) * 270;
          return [
            T(`مسئله ${n}:`, { x: PAGE_W - 56, y, size: 26, weight: 'bold', color: '#432A6B', name: `m${n}` }),
            T(
              n === 1
                ? 'یک قطار در ۳ ساعت ۲۴۰ کیلومتر رفت. سرعت متوسط قطار چند کیلومتر در ساعت بود؟'
                : n === 2
                  ? 'مادر ۶۰ هزار تومان خرید کرد و ۱۵ هزار تومان باقی ماند. پول اولیه چقدر بود؟'
                  : 'مساحت مستطیلی ۹۶ سانتی‌متر و عرض آش ۸ سانتی‌متر است. طول آن چقدر است؟',
              { x: PAGE_W - 56, y: y + 40, size: 22, width: PAGE_W - 112, lineH: 1.8, name: `mt${n}` },
            ),
            T('راه حل:', { x: PAGE_W - 56, y: y + 128, size: 20, color: '#7C4EC2', name: `sl${n}` }),
            ...writeLines(PAGE_W - 90, y + 170, 56, 2, 46, '#D0BCEF'),
          ];
        }),
        ...footer(),
      ]);
    },
  },

  /* ۷–۱۰: برگه‌های درسی */
  {
    id: 'math',
    name: 'برگهٔ ریاضی',
    category: 'subject',
    tags: ['ریاضی', 'جمع', 'ضرب', 'تمرین'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const ops = ['+', '−', '×', '÷'];
      const objs: fabric.Object[] = [
        ...headerBar('برگهٔ ریاضی', '#1D3557', 'تمرین چهار عمل اصلی'),
        ...nameDateRow(),
        T('پاسخ هر معادله را در جعبه بنویسید:', { x: PAGE_W - 56, y: 232, size: 22, color: '#457B9D', name: 'hint' }),
      ];
      for (let row = 0; row < 6; row++) {
        const y = 286 + row * 118;
        for (let col = 0; col < 2; col++) {
          const x = col === 0 ? PAGE_W - 56 : 410;
          const a = ((row * 7 + col * 13) % 89) + 9;
          const b = ((row * 5 + col * 11) % 47) + 4;
          const op = ops[(row + col) % 4];
          objs.push(
            T(`${a} ${op} ${b} =`, { x, y, size: 34, color: '#1D3557', name: `eq-${row}-${col}` }),
            R(x - 130, y - 6, 118, 58, { rx: 10, ry: 10, stroke: '#457B9D', strokeWidth: 3, fill: '#F1FAEE', name: `ans-${row}-${col}` }),
          );
        }
      }
      objs.push(...scoreBox('جمع نمره'), ...footer('تمرین ریاضی — JAHANGIRI STUDIO'));
      addAll(c, objs);
    },
  },
  {
    id: 'farsi',
    name: 'برگهٔ فارسی',
    category: 'subject',
    tags: ['فارسی', 'دیکته', 'املایی'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      addAll(c, [
        ...headerBar('برگهٔ فارسی', '#EF6461', 'دیکته و املا'),
        ...nameDateRow(),
        T('دیکتهٔ امروز:', { x: PAGE_W - 56, y: 236, size: 24, weight: 'bold', color: '#E63946', name: 'hint' }),
        R(56, 278, PAGE_W - 112, 340, { rx: 14, ry: 14, stroke: '#F4A261', strokeWidth: 3, fill: '#FFFFFF', name: 'dictation-box' }),
        ...writeLines(PAGE_W - 84, 340, 84, 5, 56, '#F4A261'),
        T('کلمات تازه:', { x: PAGE_W - 56, y: 654, size: 24, weight: 'bold', color: '#E63946', name: 'hint2' }),
        ...['باغبان', 'پروانه', 'کتابخانه', 'آفتابگردان'].flatMap((w, i) => {
          const x = PAGE_W - 56 - (i % 2) * 356;
          const y = 700 + Math.floor(i / 2) * 96;
          return [
            R(x - 330, y, 330, 72, { rx: 36, ry: 36, stroke: '#FF8FB1', strokeWidth: 3, fill: '#FFF0F6', name: `chip-${i}` }),
            T(w, { x: x - 165, y: y + 18, size: 28, align: 'center', color: '#E63946', name: `chip-t-${i}` }),
          ];
        }),
        T('یک جمله با هر کلمه بنویسید:', { x: PAGE_W - 56, y: 912, size: 22, name: 'hint3' }),
        ...writeLines(PAGE_W - 56, 976, 56, 2, 52, '#FF8FB1'),
        ...footer(),
      ]);
    },
  },
  {
    id: 'science',
    name: 'برگهٔ علوم',
    category: 'subject',
    tags: ['علوم', 'آزمایش', 'کنجکاوی'],
    build: (c) => {
      c.backgroundColor = '#F6FEFB';
      addAll(c, [
        ...headerBar('برگهٔ علوم', '#2EC4B6', 'کنجکاوی و آزمایش'),
        ...nameDateRow(),
        T('عنوان آزمایش: رشد دانهٔ لوبیا', { x: PAGE_W - 56, y: 234, size: 24, weight: 'bold', color: '#00867C', name: 'exp-title' }),
        T('وسایل مورد نیاز:', { x: PAGE_W - 56, y: 288, size: 22, color: '#00867C', name: 'h1' }),
        ...['یک دانهٔ لوبیا', 'یک لیوان شفاف', 'دستمال مرطوب'].map((t, i) =>
          T(`• ${t}`, { x: PAGE_W - 56, y: 330 + i * 44, size: 22, name: `mat-${i}` }),
        ),
        T('مراحل آزمایش:', { x: PAGE_W - 56, y: 486, size: 22, color: '#00867C', name: 'h2' }),
        ...[
          'دستمال مرطوب را در لیوان بگذارید.',
          'دانه را کنار دستمال قرار دهید.',
          'هر روز میزان رشد را اندازه بگیرید.',
          'نتیجه را در جدول بنویسید.',
        ].map((t, i) =>
          T(`${i + 1}. ${t}`, { x: PAGE_W - 56, y: 528 + i * 46, size: 22, color: '#0A3D3A', name: `step-${i}` }),
        ),
        T('شکل آزمایش خود را بکشید:', { x: PAGE_W - 56, y: 730, size: 22, color: '#00867C', name: 'h3' }),
        R(56, 772, PAGE_W - 112, 260, { rx: 16, ry: 16, stroke: '#2EC4B6', strokeWidth: 3, fill: '#FFFFFF', strokeDashArray: [10, 8], name: 'draw-box' }),
        ...footer('علوم تجربی — JAHANGIRI STUDIO'),
      ]);
    },
  },
  {
    id: 'social',
    name: 'برگهٔ مطالعات اجتماعی',
    category: 'subject',
    tags: ['مطالعات اجتماعی', 'جغرافیا', 'تاریخ'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      addAll(c, [
        ...headerBar('مطالعات اجتماعی', '#8B5E3C', 'نقشه و خط زمانی'),
        ...nameDateRow(),
        T('نقشه را کامل کنید:', { x: PAGE_W - 56, y: 234, size: 22, color: '#8B5E3C', name: 'h1' }),
        R(56, 276, PAGE_W - 112, 330, { rx: 14, ry: 14, stroke: '#C8926F', strokeWidth: 3, fill: '#FBF6EF', name: 'map-box' }),
        T('📍 منطقهٔ شما اینجاست', { x: PAGE_W / 2, y: 420, size: 26, align: 'center', color: '#8B5E3C', name: 'map-label' }),
        T('خط زمانی:', { x: PAGE_W - 56, y: 640, size: 22, color: '#8B5E3C', name: 'h2' }),
        L(86, 730, PAGE_W - 86, 730, { stroke: '#8B5E3C', strokeWidth: 4, name: 'timeline' }),
        ...[0, 1, 2, 3].map((i) => {
          const x = PAGE_W - 86 - i * ((PAGE_W - 172) / 3);
          return new fabric.Circle({
            left: x - 10,
            top: 720,
            radius: 10,
            fill: '#E63946',
            name: `tl-dot-${i}`,
          });
        }),
        T('رویداد مهم:', { x: PAGE_W - 56, y: 770, size: 22, color: '#8B5E3C', name: 'h3' }),
        ...writeLines(PAGE_W - 56, 836, 56, 3, 54, '#C8926F'),
        ...footer(),
      ]);
    },
  },

  /* ۱۱: روزنامه‌دیواری */
  {
    id: 'wall-news',
    name: 'روزنامه‌دیواری',
    category: 'wall',
    tags: ['روزنامه دیواری', 'مجله', 'ستون'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      const colW = (PAGE_W - 132) / 3;
      const objs: fabric.Object[] = [
        R(40, 34, PAGE_W - 80, 128, { fill: '#14121A', stroke: '', rx: 6, ry: 6, name: 'masthead' }),
        T('روزنامهٔ دیواری ما', { x: PAGE_W / 2, y: 52, size: 52, font: 'Lalezar', color: '#FFD166', align: 'center', name: 'mast-title' }),
        T('شمارهٔ ۱  |  ویژهٔ بهار  |  دبستان نمونه', {
          x: PAGE_W / 2,
          y: 118,
          size: 18,
          color: '#FFFFFF',
          align: 'center',
          name: 'mast-sub',
        }),
        L(40, 178, PAGE_W - 40, 178, { stroke: '#14121A', strokeWidth: 4, name: 'rule1' }),
      ];
      // سه ستون
      for (let col = 0; col < 3; col++) {
        const x = PAGE_W - 66 - (col + 1) * colW + col * 0; // راست‌به‌چپ
        const left = PAGE_W - 66 - (col + 1) * colW;
        objs.push(
          R(left, 200, colW - 16, 210, { stroke: '#8D99AE', strokeWidth: 2, fill: '#F1EBF9', rx: 8, ry: 8, name: `img-${col}` }),
          T('جای تصویر', { x: left + (colW - 16) / 2, y: 292, size: 18, align: 'center', color: '#8D99AE', name: `img-t-${col}` }),
          T(['خبر اول مدرسه', 'گزارش کلاس‌ها', 'نکتهٔ هفته'][col], {
            x: left + colW - 16,
            y: 430,
            size: 24,
            weight: 'bold',
            color: '#7C4EC2',
            name: `headline-${col}`,
          }),
          T(
            ['امروز مراسم صبحگاه با اجرای گروه سرود برگزار شد و دانش‌آموزان مورد تقدیر قرار گرفتند.',
              'کلاس سوم پروژه‌های علمی خود را به نمایش گذاشتند؛ بازدید از نمایشگاه تا جمعه ادامه دارد.',
              'خواندن روزانه ۲۰ دقیقه، حافظه و تمرکز را تقویت می‌کند. امروز یک داستان کوتاه بخوانید.'][col],
            {
              x: left + colW - 16,
              y: 474,
              size: 17,
              width: colW - 24,
              lineH: 1.8,
              color: '#2B2D42',
              name: `body-${col}`,
            },
          ),
        );
        if (col < 2) {
          objs.push(L(left - 8, 200, left - 8, 1040, { stroke: '#14121A', strokeWidth: 1.5, strokeDashArray: [6, 6], name: `col-rule-${col}` }));
        }
      }
      objs.push(
        R(66, 700, PAGE_W - 132, 250, { stroke: '#EF6461', strokeWidth: 3, fill: '#FFF5F5', strokeDashArray: [12, 8], rx: 12, ry: 12, name: 'feature-box' }),
        T('گزارش ویژه', { x: PAGE_W - 100, y: 730, size: 30, font: 'Lalezar', color: '#E63946', name: 'feature-title' }),
        T('محل قرار دادن گزارش بلند، مصاحبه یا کاریکاتور کلاسی...', {
          x: PAGE_W - 100,
          y: 790,
          size: 19,
          width: PAGE_W - 200,
          lineH: 1.9,
          color: '#2B2D42',
          name: 'feature-body',
        }),
        ...footer('روزنامهٔ دیواری — JAHANGIRI STUDIO', '#14121A'),
      );
      addAll(c, objs);
    },
  },

  /* ۱۲–۱۴: قاب‌ها */
  {
    id: 'frame-kids',
    name: 'قاب فانتزی کودکانه',
    category: 'frame',
    tags: ['قاب', 'کودکانه', 'فانتزی'],
    build: (c) => {
      c.backgroundColor = '#FFF7FB';
      const objs: fabric.Object[] = [
        makeFrame(PAGE_W, PAGE_H, 'kids', { color: '#FF5D8F', accent: '#5DDEFC', inset: 34 }),
      ];
      const star = makeStar(5, { fill: '#FFD166', name: 'orn-star' });
      star.set({ left: 120, top: 140, angle: -15 });
      star.scaleToWidth(90);
      const heart = makeHeart({ name: 'orn-heart' });
      heart.set({ left: PAGE_W - 190, top: 150, angle: 12 });
      heart.scaleToWidth(80);
      const flower = makeFlower({ petal: '#B797E5', center: '#FFD166', name: 'orn-flower' });
      flower.set({ left: 130, top: PAGE_H - 220 });
      flower.scaleToWidth(100);
      const balloon = makeStar(5, { fill: '#5DDEFC', name: 'orn-star2' });
      balloon.set({ left: PAGE_W - 170, top: PAGE_H - 210, angle: 18 });
      balloon.scaleToWidth(74);
      objs.push(
        star,
        heart,
        flower,
        balloon,
        T('عنوان کار شما اینجاست', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 - 60,
          size: 54,
          font: 'Lalezar',
          color: '#FF5D8F',
          align: 'center',
          name: 'title',
        }),
        T('اسم و کلاس خودت را بنویس', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 + 30,
          size: 28,
          color: '#7C4EC2',
          align: 'center',
          name: 'subtitle',
        }),
        ...writeLines(PAGE_W / 2 - 160, PAGE_H / 2 + 120, PAGE_W / 2 + 160, 2, 60, '#FFB3C7'),
      );
      addAll(c, objs);
    },
  },
  {
    id: 'frame-floral',
    name: 'قاب گل و گیاه',
    category: 'frame',
    tags: ['قاب', 'گل', 'گیاه', 'طبیعت'],
    build: (c) => {
      c.backgroundColor = '#FBFFFC';
      const objs: fabric.Object[] = [
        makeFrame(PAGE_W, PAGE_H, 'double', { color: '#2D6A4F', accent: '#74C69D', inset: 36 }),
      ];
      const corners: Array<[number, number, number]> = [
        [78, 78, 0],
        [PAGE_W - 78, 78, 40],
        [78, PAGE_H - 78, -40],
        [PAGE_W - 78, PAGE_H - 78, 20],
      ];
      corners.forEach(([x, y, rot], i) => {
        const f = makeFlower({
          petal: i % 2 ? '#FF8FB1' : '#9B6FD8',
          center: '#FFD166',
          name: 'orn-flower',
          angle: rot,
        });
        f.set({ left: x, top: y, originX: 'center', originY: 'center' });
        f.scaleToWidth(110);
        objs.push(f);
        const leaf = makeLeaf({ fill: '#40916C', stroke: '#2D6A4F', strokeWidth: 2, name: 'orn-leaf' });
        leaf.set({ left: x + (x < PAGE_W / 2 ? 70 : -70), top: y + (y < PAGE_H / 2 ? 70 : -70), angle: 35 });
        leaf.scaleToWidth(54);
        objs.push(leaf);
      });
      objs.push(
        T('زیبایی در جزئیات است', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 - 50,
          size: 46,
          font: 'Noto Nastaliq Urdu',
          color: '#1B4332',
          align: 'center',
          name: 'title',
        }),
        T('متن دلخواه خود را اینجا بنویسید', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 + 60,
          size: 24,
          color: '#40916C',
          align: 'center',
          name: 'subtitle',
        }),
      );
      addAll(c, objs);
    },
  },
  {
    id: 'frame-minimal',
    name: 'قاب مینیمال',
    category: 'frame',
    tags: ['قاب', 'مینیمال', 'ساده'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      addAll(c, [
        makeFrame(PAGE_W, PAGE_H, 'minimal', { color: '#14121A', accent: '#14121A', inset: 44 }),
        R(PAGE_W / 2 - 60, 96, 120, 6, { fill: '#7C4EC2', stroke: '', rx: 3, ry: 3, name: 'tick' }),
        T('ساده، شیوا، حرفه‌ای', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 - 40,
          size: 44,
          font: 'Lalezar',
          color: '#14121A',
          align: 'center',
          name: 'title',
        }),
        T('فضای کافی برای متن شما', {
          x: PAGE_W / 2,
          y: PAGE_H / 2 + 36,
          size: 22,
          color: '#8D99AE',
          align: 'center',
          name: 'subtitle',
        }),
        R(PAGE_W / 2 - 60, PAGE_H - 130, 120, 6, { fill: '#7C4EC2', stroke: '', rx: 3, ry: 3, name: 'tick2' }),
      ]);
    },
  },

  /* ۱۵: قالب رسمی مدرسه */
  {
    id: 'school-formal',
    name: 'قالب رسمی مدرسه',
    category: 'formal',
    tags: ['رسمی', 'مدرسه', 'اداری'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      addAll(c, [
        new fabric.Circle({ left: PAGE_W - 150, top: 44, radius: 56, fill: '#432A6B', stroke: '#FFD166', strokeWidth: 5, name: 'logo' }),
        T('م', { x: PAGE_W - 94, y: 62, size: 56, font: 'Lalezar', color: '#FFD166', align: 'center', name: 'logo-letter' }),
        T('دبستان نمونهٔ شهید فهمیده', { x: PAGE_W - 230, y: 56, size: 32, weight: 'bold', color: '#432A6B', name: 'school-name' }),
        T('منطقهٔ آموزش و پرورش ۱ — سال تحصیلی ۱۴۰۵', { x: PAGE_W - 230, y: 104, size: 18, color: '#7C4EC2', name: 'school-sub' }),
        L(56, 176, PAGE_W - 56, 176, { stroke: '#432A6B', strokeWidth: 3, name: 'rule' }),
        L(56, 184, PAGE_W - 56, 184, { stroke: '#FFD166', strokeWidth: 2, name: 'rule2' }),
        T('موضوع: دعوت به جلسهٔ انجمن اولیا و مربیان', { x: PAGE_W - 56, y: 230, size: 26, weight: 'bold', name: 'subject' }),
        T(
          'احترامًا، به اطلاع می‌رساند جلسهٔ انجمن اولیا و مربیان در تاریخ ۱۴۰۵/۰۹/۲۰ ساعت ۱۶ در سالن اجتماعات مدرسه برگزار خواهد شد.\nحضور گرم شما مایهٔ دلگرمی فرزندانمان است.',
          {
            x: PAGE_W - 56,
            y: 300,
            size: 23,
            width: PAGE_W - 112,
            lineH: 2.1,
            name: 'body',
          },
        ),
        ...writeLines(PAGE_W - 56, 470, 56, 3, 56, '#D0BCEF'),
        T('با تشکر — رئیس مدرسه', { x: PAGE_W - 56, y: 700, size: 24, color: '#432A6B', name: 'closing' }),
        L(430, 800, PAGE_W - 56, 800, { stroke: '#14121A', strokeWidth: 2, name: 'sign-line' }),
        T('امضا و مهر', { x: PAGE_W - 130, y: 812, size: 18, color: '#8D99AE', name: 'sign-label' }),
        R(56, PAGE_H - 130, PAGE_W - 112, 74, { fill: '#432A6B', stroke: '', rx: 10, ry: 10, name: 'footer-band' }),
        T('تهران، خیابان انقلاب، پلاک ۱۲  —  تلفن: ۸۸۸۸۱۲۳۴', {
          x: PAGE_W / 2,
          y: PAGE_H - 106,
          size: 18,
          color: '#FFFFFF',
          align: 'center',
          name: 'footer-addr',
        }),
      ]);
    },
  },

  /* ۱۶: پوستر آموزشی */
  {
    id: 'poster',
    name: 'پوستر آموزشی',
    category: 'poster',
    tags: ['پوستر', 'اعلان', 'آموزشی'],
    build: (c) => {
      c.backgroundColor = '#14121A';
      const cardW = (PAGE_W - 160) / 3;
      addAll(c, [
        new fabric.Rect({
          left: 0,
          top: 0,
          width: PAGE_W,
          height: PAGE_H,
          fill: '#14121A',
          stroke: '',
          name: 'poster-bg',
          selectable: false,
          evented: false,
        }),
        T('هفتهٔ پژوهش', { x: PAGE_W / 2, y: 96, size: 96, font: 'Lalezar', color: '#FFD166', align: 'center', name: 'title' }),
        T('راه‌حل‌های کوچک، آیندهٔ بزرگ', {
          x: PAGE_W / 2,
          y: 230,
          size: 30,
          color: '#D0BCEF',
          align: 'center',
          name: 'subtitle',
        }),
        L(200, 300, PAGE_W - 200, 300, { stroke: '#9B6FD8', strokeWidth: 4, name: 'rule' }),
        ...[0, 1, 2].flatMap((i) => {
          const x = PAGE_W - 66 - (i + 1) * cardW - i * 14;
          const left = PAGE_W - 66 - (i + 1) * cardW + i * 14;
          const colors = ['#7C4EC2', '#EF6461', '#2EC4B6'];
          return [
            R(left, 360, cardW, 420, { fill: '#1F1B2A', stroke: colors[i], strokeWidth: 4, rx: 22, ry: 22, name: `card-${i}` }),
            new fabric.Circle({
              left: left + cardW / 2 - 36,
              top: 400,
              radius: 36,
              fill: colors[i],
              name: `badge-${i}`,
            }),
            T(`${i + 1}`, { x: left + cardW / 2, y: 410, size: 44, font: 'Lalezar', color: '#FFFFFF', align: 'center', name: `badge-t-${i}` }),
            T(['آزمایش کن', 'بپرس و بررسی کن', 'ببین و بنویس'][i], {
              x: left + cardW / 2,
              y: 500,
              size: 28,
              font: 'Lalezar',
              color: '#FFFFFF',
              align: 'center',
              name: `card-title-${i}`,
            }),
            T(
              ['هر روز یک آزمایش ساده با وسایل خانه انجام بده.',
                'به هر پرسش جواب بده و منابع را بررسی کن.',
                'مشاهداتت را در دفتر علم بنویس و نقاشی کن.'][i],
              {
                x: left + cardW / 2,
                y: 560,
                size: 19,
                width: cardW - 48,
                lineH: 1.9,
                color: '#E4D9F5',
                align: 'center',
                name: `card-body-${i}`,
              },
            ),
          ];
        }),
        R(66, 840, PAGE_W - 132, 120, { fill: '#FFD166', stroke: '', rx: 60, ry: 60, name: 'cta' }),
        T('نمایشگاه علمی مدرسه — ۲۰ آذر، سالن اصلی', {
          x: PAGE_W / 2,
          y: 878,
          size: 28,
          font: 'Lalezar',
          color: '#14121A',
          align: 'center',
          name: 'cta-text',
        }),
        T('ورود برای همه آزاد است', {
          x: PAGE_W / 2,
          y: 1010,
          size: 22,
          color: '#B797E5',
          align: 'center',
          name: 'bottom',
        }),
      ]);
    },
  },

  /* ۱۷–۱۹: جلد، سربرگ، دعوت‌نامه */
  {
    id: 'notebook',
    name: 'جلد دفتر',
    category: 'stationery',
    tags: ['جلد', 'دفتر', 'کتاب'],
    build: (c) => {
      c.backgroundColor = '#7C4EC2';
      const star1 = makeStar(5, { fill: '#FFD166', name: 'star' });
      star1.set({ left: 90, top: 120, angle: -12 });
      star1.scaleToWidth(70);
      const star2 = makeStar(5, { fill: '#FF8FB1', name: 'star' });
      star2.set({ left: PAGE_W - 160, top: 130, angle: 16 });
      star2.scaleToWidth(56);
      const heart = makeHeart({ fill: '#5DDEFC', name: 'heart' });
      heart.set({ left: PAGE_W - 150, top: PAGE_H - 230, angle: -8 });
      heart.scaleToWidth(64);
      addAll(c, [
        star1,
        star2,
        heart,
        R(90, 300, PAGE_W - 180, 380, { fill: '#FFFFFF', stroke: '#FFD166', strokeWidth: 6, rx: 26, ry: 26, name: 'plate' }),
        T('دفتر من', { x: PAGE_W / 2, y: 356, size: 84, font: 'Lalezar', color: '#7C4EC2', align: 'center', name: 'title' }),
        T('درس:', { x: PAGE_W - 150, y: 500, size: 28, color: '#432A6B', name: 'label-lesson' }),
        L(PAGE_W - 250, 540, 150, 540, { stroke: '#7C4EC2', strokeWidth: 3, name: 'line-lesson' }),
        T('نام:', { x: PAGE_W - 150, y: 580, size: 28, color: '#432A6B', name: 'label-name' }),
        L(PAGE_W - 230, 620, 150, 620, { stroke: '#7C4EC2', strokeWidth: 3, name: 'line-name' }),
        T('سال تحصیلی ۱۴۰۵', {
          x: PAGE_W / 2,
          y: PAGE_H - 190,
          size: 30,
          color: '#F1EBF9',
          align: 'center',
          name: 'year',
        }),
        ...footer('JAHANGIRI STUDIO', '#D0BCEF'),
      ]);
    },
  },
  {
    id: 'letterhead',
    name: 'سربرگ',
    category: 'stationery',
    tags: ['سربرگ', 'نامه', 'اداری'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      addAll(c, [
        new fabric.Circle({ left: PAGE_W - 138, top: 40, radius: 44, fill: '#00A6A6', name: 'logo' }),
        T('م', { x: PAGE_W - 94, y: 50, size: 46, font: 'Lalezar', color: '#FFFFFF', align: 'center', name: 'logo-letter' }),
        T('شرکت فناوری هوشمند آریا', { x: PAGE_W - 200, y: 48, size: 30, weight: 'bold', color: '#011627', name: 'org' }),
        T('طراحی و توسعهٔ نرم‌افزارهای آموزشی', { x: PAGE_W - 200, y: 92, size: 17, color: '#00A6A6', name: 'org-sub' }),
        L(56, 156, PAGE_W - 56, 156, { stroke: '#00A6A6', strokeWidth: 3, name: 'rule' }),
        T('شماره: ۱۴۰۵/۸۷۲   تاریخ: ۱۴۰۵/۰۹/۱۲', { x: PAGE_W - 56, y: 178, size: 18, color: '#8D99AE', name: 'meta' }),
        T('جناب آقای / خانم …………………', { x: PAGE_W - 56, y: 250, size: 26, weight: 'bold', name: 'addressee' }),
        T('موضوع: همکاری آموزشی', { x: PAGE_W - 56, y: 306, size: 24, color: '#00A6A6', weight: 'bold', name: 'subject' }),
        T(
          'با سلام و احترام،\nبدین‌وسیله به استحضار می‌رساند شرکت ما آمادگی خود را برای همکاری در پروژه‌های آموزشی اعلام می‌دارد. خواهشمند است نظرات خود را از طریق روابط عمومی اعلام فرمایید.',
          {
            x: PAGE_W - 56,
            y: 370,
            size: 23,
            width: PAGE_W - 112,
            lineH: 2.2,
            name: 'body',
          },
        ),
        ...writeLines(PAGE_W - 56, 560, 56, 4, 56, '#A8DADC'),
        T('با احترام — مدیرعامل', { x: PAGE_W - 56, y: 830, size: 24, name: 'closing' }),
        L(420, 930, PAGE_W - 56, 930, { stroke: '#011627', strokeWidth: 2, name: 'sign-line' }),
        R(56, PAGE_H - 150, PAGE_W - 112, 92, { fill: '#011627', stroke: '', rx: 8, ry: 8, name: 'footer-band' }),
        T('تهران، خیابان آزادی، برج آریا، طبقه ۷  |  info@arya.example  |  ۰۲۱-۸۸۷۷۶۶۵۵', {
          x: PAGE_W / 2,
          y: PAGE_H - 118,
          size: 17,
          color: '#A8DADC',
          align: 'center',
          name: 'footer-contact',
        }),
      ]);
    },
  },
  {
    id: 'invitation',
    name: 'دعوت‌نامه',
    category: 'stationery',
    tags: ['دعوت', 'دعوت‌نامه', 'مراسم'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      const objs: fabric.Object[] = [
        makeFrame(PAGE_W, PAGE_H, 'classic', { color: '#B797E5', accent: '#FFD166', inset: 34 }),
      ];
      const fl = (x: number, y: number, petal: string) => {
        const f = makeFlower({ petal, center: '#FFD166', name: 'orn-flower' });
        f.set({ left: x, top: y, originX: 'center', originY: 'center' });
        f.scaleToWidth(92);
        return f;
      };
      objs.push(
        fl(96, 96, '#FF8FB1'),
        fl(PAGE_W - 96, 96, '#B797E5'),
        fl(96, PAGE_H - 96, '#B797E5'),
        fl(PAGE_W - 96, PAGE_H - 96, '#FF8FB1'),
        T('دعوت‌نامه', {
          x: PAGE_W / 2,
          y: 260,
          size: 88,
          font: 'Noto Nastaliq Urdu',
          color: '#432A6B',
          align: 'center',
          name: 'title',
        }),
        L(PAGE_W / 2 - 110, 430, PAGE_W / 2 + 110, 430, { stroke: '#FFD166', strokeWidth: 4, name: 'rule' }),
        T(
          'با کمال مسرت از شما دعوت می‌شود در مراسم جشن پایان‌سال\nکودکان ما حضور یابید.',
          {
            x: PAGE_W / 2,
            y: 480,
            size: 26,
            width: PAGE_W - 240,
            lineH: 2.1,
            align: 'center',
            color: '#523285',
            name: 'body',
          },
        ),
        T('روز پنجشنبه — ساعت ۱۷', {
          x: PAGE_W / 2,
          y: 640,
          size: 36,
          font: 'Lalezar',
          color: '#7C4EC2',
          align: 'center',
          name: 'date',
        }),
        T('مکان: سالن اجتماعات فرهنگسرا', {
          x: PAGE_W / 2,
          y: 720,
          size: 26,
          color: '#523285',
          align: 'center',
          name: 'place',
        }),
        R(PAGE_W / 2 - 150, 810, 300, 84, { fill: '#7C4EC2', stroke: '', rx: 42, ry: 42, name: 'rsvp-box' }),
        T('حضور شما زینت ماست', {
          x: PAGE_W / 2,
          y: 834,
          size: 24,
          color: '#FFFFFF',
          align: 'center',
          name: 'rsvp',
        }),
      );
      addAll(c, objs);
    },
  },

  /* ۲۰: برگهٔ امتحانی */
  {
    id: 'exam',
    name: 'برگهٔ امتحانی',
    category: 'formal',
    tags: ['امتحان', 'آزمون', 'نمره'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const objs: fabric.Object[] = [
        R(40, 34, PAGE_W - 80, 150, { fill: '#2B2D42', stroke: '', rx: 10, ry: 10, name: 'exam-head' }),
        T('برگهٔ امتحان', { x: PAGE_W / 2, y: 52, size: 46, font: 'Lalezar', color: '#FFFFFF', align: 'center', name: 'title' }),
        T('درس: علوم  |  پایه: سوم  |  مدت: ۶۰ دقیقه', {
          x: PAGE_W / 2,
          y: 118,
          size: 20,
          color: '#FFD166',
          align: 'center',
          name: 'meta',
        }),
        T('نام:', { x: PAGE_W - 60, y: 214, size: 22, weight: 'bold', name: 'n1' }),
        L(PAGE_W - 120, 246, PAGE_W - 260, 246, { stroke: '#14121A', strokeWidth: 2, name: 'nl1' }),
        T('کلاس:', { x: 330, y: 214, size: 22, weight: 'bold', name: 'n2' }),
        L(150, 246, 330, 246, { stroke: '#14121A', strokeWidth: 2, name: 'nl2' }),
        L(56, 274, PAGE_W - 56, 274, { stroke: '#E63946', strokeWidth: 3, name: 'rule' }),
      ];
      const questions = [
        'سه ویژگی آب را نام ببرید.',
        'چرا گیاهان به نور خورشید نیاز دارند؟',
        'تفاوت جامد و مایع را با مثال بنویسید.',
        'آزمایش «رشد دانه» را خلاصه کنید.',
      ];
      questions.forEach((q, i) => {
        const y = 310 + i * 160;
        objs.push(
          T(`${i + 1}. ${q}  (${i + 1} نمره)`, {
            x: PAGE_W - 56,
            y,
            size: 23,
            color: '#2B2D42',
            name: `q-${i}`,
          }),
          ...writeLines(PAGE_W - 90, y + 50, 56, 2, 46, '#8D99AE'),
        );
      });
      objs.push(
        R(56, PAGE_H - 190, PAGE_W - 112, 96, { fill: '#EDF2F4', stroke: '#2B2D42', strokeWidth: 3, rx: 12, ry: 12, name: 'total-box' }),
        T('جمع نمرات:', { x: PAGE_W - 100, y: PAGE_H - 156, size: 28, weight: 'bold', color: '#E63946', name: 'total-label' }),
        L(200, PAGE_H - 118, 100, PAGE_H - 118, { stroke: '#E63946', strokeWidth: 3, name: 'total-line' }),
        ...footer('امتحان نهایی — JAHANGIRI STUDIO'),
      );
      addAll(c, objs);
    },
  },

  /* ۲۱–۲۲: ساعت و جدول ارقام */
  {
    id: 'clock-practice',
    name: 'برگهٔ تمرین ساعت',
    category: 'subject',
    tags: ['ساعت', 'زمان', 'عقربه', 'ریاضی'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      addAll(c, [
        ...headerBar('برگهٔ تمرین ساعت', '#E63946', 'خواندن ساعت عقربه‌ای'),
        ...nameDateRow(),
        T('ساعت هر صفحه را بنویسید:', { x: PAGE_W - 56, y: 236, size: 22, color: '#E63946', name: 'hint' }),
      ]);
      const times: Array<[number, number]> = [
        [2, 0],
        [5, 30],
        [8, 15],
        [10, 45],
      ];
      const cellW = (PAGE_W - 112) / 2;
      times.forEach(([h, m], i) => {
        const col = i % 2;
        const cx = col === 0 ? PAGE_W - 56 - cellW / 2 : 56 + cellW / 2;
        const row = Math.floor(i / 2);
        const top = 300 + row * 390;
        addAll(c, [
          makeClock({
            left: cx - 95,
            top,
            size: 190,
            hour: h,
            minute: m,
            accent: '#E63946',
            name: `clock-${i + 1}`,
          }),
          T('ساعت چند است؟', {
            x: cx,
            y: top + 214,
            size: 22,
            align: 'center',
            color: '#2B2D42',
            name: `q-${i + 1}`,
          }),
          L(cx - 120, top + 278, cx + 120, top + 278, {
            stroke: '#F4A261',
            strokeWidth: 3,
            strokeDashArray: [3, 8],
            strokeLineCap: 'round',
            name: `answer-line-${i + 1}`,
          }),
        ]);
      });
      addAll(c, [...scoreBox('نمره'), ...footer('ساعت و زمان — JAHANGIRI STUDIO')]);
    },
  },
  {
    id: 'place-value',
    name: 'برگهٔ جدول ارقام',
    category: 'subject',
    tags: ['دهگان', 'صدگان', 'هزارگان', 'ارقام', 'جدول'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const tableW = 116 * 4;
      addAll(c, [
        ...headerBar('جدول دهگان، صدگان و هزارگان', '#432A6B', 'ارقام مکانی عدد'),
        ...nameDateRow(),
        T('۳۴۵۷ = ۳ هزار + ۴ صد + ۵ ده + ۷ یک', {
          x: PAGE_W / 2,
          y: 234,
          size: 28,
          align: 'center',
          weight: 'bold',
          color: '#7C4EC2',
          name: 'example-decomposition',
        }),
        T('عدد ۳۴۵۷ را در جدول بنویسید:', { x: PAGE_W - 56, y: 306, size: 22, color: '#432A6B', name: 'h1' }),
        makePlaceValueTable({
          columns: ['هزارگان', 'صدگان', 'دهگان', 'یکان'],
          rows: 2,
          example: ['۳', '۴', '۵', '۷'],
          left: (PAGE_W - tableW) / 2,
          top: 348,
          name: 'table-1',
        }),
        T('عدد ۲۸۶۴ را تجزیه کنید:', { x: PAGE_W - 56, y: 620, size: 22, color: '#432A6B', name: 'h2' }),
        makePlaceValueTable({
          columns: ['هزارگان', 'صدگان', 'دهگان', 'یکان'],
          rows: 2,
          left: (PAGE_W - tableW) / 2,
          top: 660,
          name: 'table-2',
        }),
        T('تجزیهٔ عدد:', { x: PAGE_W - 56, y: 900, size: 22, color: '#432A6B', name: 'h3' }),
        ...writeLines(PAGE_W - 56, 960, 56, 2, 52, '#D0BCEF'),
        ...scoreBox('نمره'),
        ...footer('ارقام مکانی — JAHANGIRI STUDIO'),
      ]);
    },
  },
  /* ── ۲۳–۲۷: پنج قالب جدید ── */
  {
    id: 'weekly-plan',
    name: 'برنامهٔ هفتگی من',
    category: 'formal',
    tags: ['برنامه', 'هفتگی', 'جدول', 'کلاس', 'درس', 'زنگ'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const objs: fabric.Object[] = [
        ...headerBar('برنامهٔ هفتگی من', '#432A6B', 'درس‌ها و زنگ‌های روزانه'),
        T('نام:', { x: PAGE_W - 56, y: 156, size: 20, name: 'label-name' }),
        L(PAGE_W - 148, 188, PAGE_W - 56, 188, { stroke: '#14121A', strokeWidth: 2, name: 'line-name' }),
        T('کلاس:', { x: 300, y: 156, size: 20, name: 'label-class' }),
        L(56, 188, 300, 188, { stroke: '#14121A', strokeWidth: 2, name: 'line-class' }),
      ];
      const x0 = 56;
      const x1 = PAGE_W - 56;
      const tableW = x1 - x0;
      const dayW = 118;
      const slotW = (tableW - dayW) / 4;
      const y0 = 224;
      const headH = 46;
      const rowH = 86;
      const days = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه'];
      const sample: string[][] = [
        ['ریاضی', 'فارسی', 'علوم', 'ورزش'],
        ['فارسی', 'هنر', 'ریاضی', 'مطالعه'],
      ];
      objs.push(R(x0, y0, tableW, headH, { fill: '#432A6B', stroke: '', name: 'thead' }));
      objs.push(T('روز', { x: x0 + dayW / 2, y: y0 + 9, size: 20, align: 'center', color: '#FFFFFF', weight: 'bold', name: 'th-day' }));
      ['زنگ اول', 'زنگ دوم', 'زنگ سوم', 'زنگ چهارم'].forEach((t, i) => {
        objs.push(
          T(t, {
            x: x0 + dayW + slotW * (i + 0.5),
            y: y0 + 11,
            size: 17,
            align: 'center',
            color: '#FFD166',
            weight: 'bold',
            name: `th-${i}`,
          }),
        );
      });
      days.forEach((d, r) => {
        const y = y0 + headH + r * rowH;
        if (r % 2 === 0) {
          objs.push(R(x0, y, tableW, rowH, { fill: '#F4F0FF', stroke: '', name: `rowbg-${r}` }));
        }
        objs.push(
          T(d, { x: x0 + dayW / 2, y: y + rowH / 2 - 15, size: 19, align: 'center', color: '#432A6B', weight: 'bold', name: `day-${r}` }),
        );
        objs.push(L(x0 + dayW, y, x0 + dayW, y + rowH, { stroke: '#432A6B', strokeWidth: 1.5, name: `vsep-day-${r}` }));
        for (let i = 1; i < 4; i++) {
          objs.push(L(x0 + dayW + slotW * i, y, x0 + dayW + slotW * i, y + rowH, { stroke: '#C9B8F2', strokeWidth: 1, name: `vsep-${r}-${i}` }));
        }
        objs.push(L(x0, y + rowH, x1, y + rowH, { stroke: '#432A6B', strokeWidth: 1.5, name: `hsep-${r}` }));
        if (r < 2) {
          sample[r].forEach((cell, i) => {
            objs.push(
              T(cell, {
                x: x0 + dayW + slotW * (i + 0.5),
                y: y + rowH / 2 - 14,
                size: 18,
                align: 'center',
                color: '#14121A',
                name: `cell-${r}-${i}`,
              }),
            );
          });
        }
      });
      objs.push(R(x0, y0, tableW, headH + days.length * rowH, { fill: 'transparent', stroke: '#432A6B', strokeWidth: 3, name: 'table-frame' }));
      objs.push(
        T('دو روز اول نمونه است؛ بقیهٔ هفته را خودتان تکمیل کنید ✎', {
          x: PAGE_W / 2,
          y: y0 + headH + days.length * rowH + 26,
          size: 18,
          align: 'center',
          color: '#7C4EC2',
          name: 'hint',
        }),
      );
      addAll(c, [...objs, ...footer('برنامهٔ هفتگی — JAHANGIRI STUDIO')]);
    },
  },
  {
    id: 'certificate',
    name: 'لوح تقدیر',
    category: 'formal',
    tags: ['تقدیر', 'لوح', 'تشکر', 'جایزه', 'قدردانی', 'دیپلم'],
    build: (c) => {
      c.backgroundColor = '#FFFDF7';
      const objs: fabric.Object[] = [
        makeFrame(PAGE_W, PAGE_H, 'double', { color: '#B7770E', accent: '#E9B949', inset: 26 }),
        T('تقدیرنامه', { x: PAGE_W / 2, y: 118, size: 78, font: 'Lalezar', align: 'center', color: '#B7770E', name: 'title' }),
        T('به رسم یادبود', { x: PAGE_W / 2, y: 232, size: 22, align: 'center', color: '#8D99AE', name: 'subtitle' }),
        T('این لوح به پاس تلاش‌های ارزشمند، پشتکار و کسب نتایج درخشان', {
          x: PAGE_W / 2,
          y: 330,
          size: 24,
          align: 'center',
          color: '#2B2D42',
          name: 'body1',
        }),
        T('تقدیم می‌شود', { x: PAGE_W / 2, y: 378, size: 24, align: 'center', color: '#2B2D42', name: 'body2' }),
        T('نام و نام خانوادگی دانش‌آموز', {
          x: PAGE_W / 2,
          y: 452,
          size: 36,
          font: 'Lalezar',
          align: 'center',
          color: '#7C4EC2',
          name: 'student',
        }),
        L(PAGE_W / 2 - 230, 516, PAGE_W / 2 + 230, 516, { stroke: '#E9B949', strokeWidth: 3, name: 'name-rule' }),
        T('با آرزوی موفقیت‌های روزافزون', { x: PAGE_W / 2, y: 548, size: 20, align: 'center', color: '#8D99AE', name: 'wish' }),
        T('امضا و مهر مدرسه:', { x: PAGE_W - 96, y: 790, size: 20, color: '#2B2D42', name: 'sig-label' }),
        L(PAGE_W - 330, 838, PAGE_W - 96, 838, { stroke: '#2B2D42', strokeWidth: 2, name: 'sig-line' }),
        T('تاریخ:', { x: 96, y: 790, size: 20, align: 'left', color: '#2B2D42', name: 'date-label' }),
        L(96, 838, 320, 838, { stroke: '#2B2D42', strokeWidth: 2, name: 'date-line' }),
      ];
      const star = makeStar(5, { fill: '#FFD166', stroke: '#E9B949', strokeWidth: 4, name: 'orn-star' });
      star.set({ left: PAGE_W / 2 - 52, top: 636, angle: 0 });
      star.scaleToWidth(104);
      const flowerL = makeFlower({ petal: '#F4A261', center: '#FFD166', name: 'orn-flower-l' });
      flowerL.set({ left: 74, top: 96 });
      flowerL.scaleToWidth(86);
      const flowerR = makeFlower({ petal: '#F4A261', center: '#FFD166', name: 'orn-flower-r' });
      flowerR.set({ left: PAGE_W - 160, top: 96 });
      flowerR.scaleToWidth(86);
      const leafL = makeLeaf({ fill: '#74C69D', stroke: '#2D6A4F', strokeWidth: 2, name: 'orn-leaf-l' });
      leafL.set({ left: 92, top: PAGE_H - 200, angle: -30 });
      leafL.scaleToWidth(74);
      const leafR = makeLeaf({ fill: '#74C69D', stroke: '#2D6A4F', strokeWidth: 2, name: 'orn-leaf-r' });
      leafR.set({ left: PAGE_W - 166, top: PAGE_H - 200, angle: 30 });
      leafR.scaleToWidth(74);
      addAll(c, [...objs, star, flowerL, flowerR, leafL, leafR, ...footer('تقدیرنامه — JAHANGIRI STUDIO', '#B7770E')]);
    },
  },
  {
    id: 'mind-map',
    name: 'نقشهٔ ذهنی',
    category: 'subject',
    tags: ['نقشه ذهنی', 'مغز', 'ایده', 'برنامه‌ریزی', 'طرح'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const objs: fabric.Object[] = [
        ...headerBar('نقشهٔ ذهنی', '#7C4EC2', 'ایده‌ها را دور محور اصلی بنویسید'),
      ];
      const cx = PAGE_W / 2;
      const cy = 620;
      const branches: Array<{ t: string; x: number; y: number; fill: string; tc: string }> = [
        { t: 'هدف‌ها', x: cx + 210, y: 330, fill: '#FFD166', tc: '#4A3200' },
        { t: 'منابع', x: cx + 250, y: 560, fill: '#5DDEFC', tc: '#04353F' },
        { t: 'قدم اول', x: cx + 190, y: 790, fill: '#FF9FB2', tc: '#5C1024' },
        { t: 'زمان‌بندی', x: cx - 210, y: 330, fill: '#2EC4B6', tc: '#04322E' },
        { t: 'یادداشت‌ها', x: cx - 250, y: 560, fill: '#B797E5', tc: '#2E1A54' },
        { t: 'نتیجه', x: cx - 190, y: 790, fill: '#EF6461', tc: '#FFFFFF' },
      ];
      branches.forEach((b, i) => {
        objs.push(
          L(cx, cy, b.x, b.y, { stroke: '#C9B8F2', strokeWidth: 3, strokeLineCap: 'round', name: `branch-line-${i}` }),
        );
        objs.push(
          R(b.x - 108, b.y - 34, 216, 68, { fill: b.fill, stroke: '', rx: 34, ry: 34, name: `branch-${i}` }),
        );
        objs.push(
          T(b.t, { x: b.x, y: b.y - 17, size: 24, align: 'center', color: b.tc, weight: 'bold', name: `branch-text-${i}` }),
        );
      });
      objs.push(R(cx - 140, cy - 62, 280, 124, { fill: '#432A6B', stroke: '', rx: 62, ry: 62, name: 'core' }));
      objs.push(T('ایدهٔ اصلی', { x: cx, y: cy - 24, size: 34, font: 'Lalezar', align: 'center', color: '#FFFFFF', name: 'core-text' }));
      objs.push(
        T('هر شاخه را با رنگ و کلمهٔ کلیدی پر کنید', {
          x: PAGE_W / 2,
          y: 950,
          size: 20,
          align: 'center',
          color: '#8D99AE',
          name: 'hint',
        }),
      );
      addAll(c, [...objs, ...footer('نقشهٔ ذهنی — JAHANGIRI STUDIO')]);
    },
  },
  {
    id: 'vocabulary',
    name: 'واژگان جدید',
    category: 'subject',
    tags: ['واژه', 'کلمه', 'دیکته', 'فارسی', 'معنی', 'جمله'],
    build: (c) => {
      c.backgroundColor = '#FFFFFF';
      const objs: fabric.Object[] = [
        ...headerBar('واژگان جدید', '#EF6461', 'درس فارسی — معنی و جمله‌سازی'),
        ...nameDateRow(),
      ];
      const x0 = 56;
      const x1 = PAGE_W - 56;
      const tableW = x1 - x0;
      const cols = [0.3, 0.3, 0.4];
      const y0 = 224;
      const headH = 48;
      const rowH = 78;
      const rows = 8;
      const labels = ['واژه', 'معنی', 'جملهٔ من'];
      objs.push(R(x0, y0, tableW, headH, { fill: '#EF6461', stroke: '', name: 'thead' }));
      let acc = 0;
      labels.forEach((lab, i) => {
        const w = tableW * cols[i];
        const cx = x0 + acc + w / 2;
        objs.push(T(lab, { x: cx, y: y0 + 11, size: 20, align: 'center', color: '#FFFFFF', weight: 'bold', name: `th-${i}` }));
        if (i > 0) objs.push(L(x0 + acc, y0, x0 + acc, y0 + headH + rows * rowH, { stroke: '#F5A9A0', strokeWidth: 1.5, name: `vsep-${i}` }));
        acc += w;
      });
      for (let r = 0; r <= rows; r++) {
        const y = y0 + headH + r * rowH;
        objs.push(L(x0, y, x1, y, { stroke: r === rows ? '#EF6461' : '#F5C9C4', strokeWidth: r === rows ? 3 : 1.5, name: `hsep-${r}` }));
      }
      const words: Array<[string, string, string]> = [
        ['مهربانی', 'خوش‌رفتاری و محبت', 'همسایهٔ مهربانی کرد.'],
        ['پشتکار', 'تلاش پیوسته', 'با پشتکار درس خواند.'],
        ['کنجکاوی', 'اشتیاق به دانستن', 'کنجکاوی علم می‌آورد.'],
      ];
      words.forEach(([w, m, s], r) => {
        const y = y0 + headH + r * rowH;
        objs.push(T(w, { x: x0 + tableW * 0.15, y: y + 22, size: 21, align: 'center', color: '#432A6B', weight: 'bold', name: `w-${r}` }));
        objs.push(T(m, { x: x0 + tableW * 0.45, y: y + 24, size: 19, align: 'center', color: '#14121A', name: `m-${r}` }));
        objs.push(T(s, { x: x0 + tableW * 0.8, y: y + 24, size: 18, align: 'center', color: '#8D99AE', name: `s-${r}` }));
      });
      objs.push(R(x0, y0, tableW, headH + rows * rowH, { fill: 'transparent', stroke: '#EF6461', strokeWidth: 3, name: 'table-frame' }));
      objs.push(
        T('سه واژهٔ نمونه دارد؛ بقیهٔ خانه‌ها را خودتان پر کنید', {
          x: PAGE_W / 2,
          y: y0 + headH + rows * rowH + 24,
          size: 18,
          align: 'center',
          color: '#EF6461',
          name: 'hint',
        }),
      );
      addAll(c, [...objs, ...scoreBox('نمره'), ...footer('واژگان — JAHANGIRI STUDIO')]);
    },
  },
  {
    id: 'reading-poster',
    name: 'پوستر کتاب بخوانیم',
    category: 'poster',
    tags: ['پوستر', 'کتاب', 'مطالعه', 'کتابخانه', 'خواندن'],
    build: (c) => {
      c.backgroundColor = '#FFF8E7';
      const objs: fabric.Object[] = [
        R(30, 30, PAGE_W - 60, PAGE_H - 60, { fill: 'transparent', stroke: '#E63946', strokeWidth: 6, rx: 26, ry: 26, name: 'border' }),
        R(48, 48, PAGE_W - 96, PAGE_H - 96, { fill: 'transparent', stroke: '#FFD166', strokeWidth: 2.5, rx: 18, ry: 18, name: 'border-inner' }),
        T('کتاب بخوانیم!', { x: PAGE_W / 2, y: 110, size: 84, font: 'Lalezar', align: 'center', color: '#E63946', name: 'title' }),
        T('هر روز کمی بخوان، کمی یاد بگیر، کمی بزرگ‌تر شو', {
          x: PAGE_W / 2,
          y: 250,
          size: 26,
          align: 'center',
          color: '#432A6B',
          weight: 'bold',
          name: 'slogan',
        }),
      ];
      const books: Array<{ fill: string; angle: number; x: number }> = [
        { fill: '#7C4EC2', angle: -8, x: PAGE_W / 2 - 250 },
        { fill: '#2EC4B6', angle: 4, x: PAGE_W / 2 - 80 },
        { fill: '#FFD166', angle: -3, x: PAGE_W / 2 + 90 },
      ];
      books.forEach((b, i) => {
        const cover = R(b.x, 470, 150, 210, { fill: b.fill, stroke: '#2B2D42', strokeWidth: 4, rx: 6, ry: 6, angle: b.angle, name: `book-${i}` });
        const pages = R(b.x + 18, 486, 120, 178, { fill: '#FFFFFF', stroke: '#2B2D42', strokeWidth: 2, angle: b.angle, name: `book-pages-${i}` });
        const line1 = L(b.x + 36, 540, b.x + 122, 540, { stroke: '#8D99AE', strokeWidth: 3, angle: b.angle, name: `book-l1-${i}` });
        const line2 = L(b.x + 36, 576, b.x + 122, 576, { stroke: '#8D99AE', strokeWidth: 3, angle: b.angle, name: `book-l2-${i}` });
        objs.push(cover, pages, line1, line2);
      });
      objs.push(
        T('۲۰ دقیقه در روز', { x: PAGE_W / 2, y: 740, size: 44, font: 'Lalezar', align: 'center', color: '#2EC4B6', name: 'time-title' }),
      );
      objs.push(
        T('بهترین هدیه برای مغزت همین امروز شروع کن', {
          x: PAGE_W / 2,
          y: 826,
          size: 24,
          align: 'center',
          color: '#432A6B',
          name: 'cta',
        }),
      );
      const star1 = makeStar(5, { fill: '#FFD166', stroke: '#E9B949', strokeWidth: 3, name: 'orn-star1' });
      star1.set({ left: 96, top: 380, angle: -14 });
      star1.scaleToWidth(72);
      const star2 = makeStar(5, { fill: '#FFD166', stroke: '#E9B949', strokeWidth: 3, name: 'orn-star2' });
      star2.set({ left: PAGE_W - 168, top: 384, angle: 12 });
      star2.scaleToWidth(72);
      const heart = makeHeart({ name: 'orn-heart' });
      heart.set({ left: PAGE_W / 2 - 44, top: 906, angle: 6 });
      heart.scaleToWidth(66);
      const leafL = makeLeaf({ fill: '#74C69D', stroke: '#2D6A4F', strokeWidth: 2, name: 'orn-leaf-l' });
      leafL.set({ left: 92, top: 940, angle: -40 });
      leafL.scaleToWidth(70);
      const leafR = makeLeaf({ fill: '#74C69D', stroke: '#2D6A4F', strokeWidth: 2, name: 'orn-leaf-r' });
      leafR.set({ left: PAGE_W - 162, top: 940, angle: 40 });
      leafR.scaleToWidth(70);
      addAll(c, [...objs, star1, star2, heart, leafL, leafR, ...footer('کتاب بخوانیم — JAHANGIRI STUDIO', '#E63946')]);
    },
  },
];

/* ─────────────────────── پیش‌نمایش ─────────────────────── */

const previewCache = new Map<string, string>();

export function getTemplate(id: string): TemplateDef | null {
  return TEMPLATES.find((t) => t.id === id) ?? null;
}

/** رندر واقعی قالب در ابعاد کوچک برای کارت پیش‌نمایش */
export function previewTemplate(t: TemplateDef, targetWidth = 260): string {
  const key = `${t.id}@${targetWidth}`;
  const cached = previewCache.get(key);
  if (cached) return cached;
  const el = document.createElement('canvas');
  const sc = new fabric.StaticCanvas(el, {
    width: PAGE_W,
    height: PAGE_H,
    renderOnAddRemove: false,
    enableRetinaScaling: false,
  });
  sc.backgroundColor = '#FFFFFF';
  try {
    t.build(sc);
    sc.renderAll();
    const url = sc.toDataURL({
      format: 'png',
      multiplier: targetWidth / PAGE_W,
      enableRetinaScaling: false,
    });
    previewCache.set(key, url);
    return url;
  } finally {
    sc.dispose();
  }
}

/** پاک کردن کش پیش‌نمایش (برای بارگذاری مجدد فونت) */
export function clearPreviewCache(): void {
  previewCache.clear();
}
