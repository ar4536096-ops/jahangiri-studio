/**
 * کارخانهٔ اشکال: مربع، دایره، خط، فلش، قلب، ستاره، گل، قاب تزئینی…
 * همه واقعی و قابل ویرایش در بوم fabric ساخته می‌شوند.
 */
import { fabric } from 'fabric';

export type Common = Partial<
  fabric.IRectOptions &
    fabric.ICircleOptions &
    fabric.IEllipseOptions &
    fabric.ILineOptions &
    fabric.IPolylineOptions &
    fabric.IPathOptions &
    fabric.ITriangleOptions &
    fabric.IGroupOptions &
    fabric.ITextOptions
>;

function base(opts: Common = {}): Common {
  return {
    fill: '#7C4EC2',
    stroke: '',
    strokeWidth: 0,
    left: 100,
    top: 100,
    ...opts,
  };
}

export function makeRect(opts: Common = {}): fabric.Rect {
  return new fabric.Rect(base({ width: 180, height: 140, rx: 0, ry: 0, ...opts }));
}

export function makeRoundRect(opts: Common = {}): fabric.Rect {
  return new fabric.Rect(base({ width: 180, height: 140, rx: 24, ry: 24, ...opts }));
}

export function makeCircle(opts: Common = {}): fabric.Circle {
  return new fabric.Circle(base({ radius: 80, ...opts }));
}

export function makeEllipse(opts: Common = {}): fabric.Ellipse {
  return new fabric.Ellipse(base({ rx: 100, ry: 62, ...opts }));
}

export function makeLine(x1 = 60, y1 = 60, x2 = 320, y2 = 60, opts: Common = {}): fabric.Line {
  return new fabric.Line([x1, y1, x2, y2], {
    stroke: '#14121A',
    strokeWidth: 4,
    ...opts,
  } as fabric.ILineOptions);
}

/** فلش افقی/عمودی/مورب — گروهی از بدنه و نوک */
export function makeArrow(opts: Common & { dir?: 'right' | 'left' | 'up' | 'down' } = {}): fabric.Group {
  const { dir = 'right', ...rest } = opts;
  const stroke = (rest.stroke as string) ?? '';
  const fill = (rest.fill as string) ?? '#7C4EC2';
  const shaft = new fabric.Rect({
    left: 0,
    top: 26,
    width: 120,
    height: 20,
    fill,
    rx: 6,
    ry: 6,
  });
  const head = new fabric.Triangle({
    left: 110,
    top: 16,
    width: 46,
    height: 40,
    fill,
    angle: 90,
  });
  const group = new fabric.Group([shaft, head], {
    left: 100,
    top: 100,
    ...rest,
  });
  const angles: Record<string, number> = { right: 0, down: 90, left: 180, up: 270 };
  group.set({ angle: angles[dir] });
  if (stroke) {
    group.set({ stroke, strokeWidth: 2 });
  }
  return group;
}

export function makePolygon(sides = 3, opts: Common = {}): fabric.Polygon {
  const r = 90;
  const pts: fabric.Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
    pts.push(new fabric.Point(r + r * Math.cos(a), r + r * Math.sin(a)));
  }
  return new fabric.Polygon(pts, base({ ...opts }));
}

export function makeStar(points = 5, opts: Common = {}): fabric.Path {
  const cx = 60;
  const cy = 60;
  const outer = 58;
  const inner = outer * 0.45;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  d += 'Z';
  return new fabric.Path(d, base({ ...opts }));
}

export function makeHeart(opts: Common = {}): fabric.Path {
  const d =
    'M 50 88 C 20 66, 4 50, 4 31 C 4 14, 17 4, 31 4 C 40 4, 47 9, 50 16 ' +
    'C 53 9, 60 4, 69 4 C 83 4, 96 14, 96 31 C 96 50, 80 66, 50 88 Z';
  return new fabric.Path(d, base({ fill: '#FF5D8F', ...opts }));
}

/** گل فانتزی با ۶ گلبرگ */
export function makeFlower(opts: Common & { petal?: string; center?: string } = {}): fabric.Group {
  const { petal = '#FF8FB1', center = '#FFD166', ...rest } = opts;
  const parts: fabric.Object[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = i * 60;
    const rad = ((ang - 90) * Math.PI) / 180;
    parts.push(
      new fabric.Ellipse({
        rx: 15,
        ry: 28,
        fill: petal,
        originX: 'center',
        originY: 'center',
        left: 60 + Math.cos(rad) * 26,
        top: 60 + Math.sin(rad) * 26,
        angle: ang,
      }),
    );
  }
  parts.push(
    new fabric.Circle({
      radius: 14,
      fill: center,
      originX: 'center',
      originY: 'center',
      left: 60,
      top: 60,
    }),
  );
  return new fabric.Group(parts, { left: 100, top: 100, ...rest });
}

/** برگ ساده */
export function makeLeaf(opts: Common = {}): fabric.Path {
  const d = 'M 10 70 C 10 30, 45 5, 85 8 C 82 50, 50 82, 10 70 Z M 14 66 C 40 55, 62 35, 78 14';
  return new fabric.Path(d, base({ fill: '#40916C', stroke: '#2D6A4F', strokeWidth: 2, ...opts }));
}

/**
 * قاب تزئینی در ابعاد داده‌شده (معمولاً هم‌اندازهٔ صفحه)
 * style: classic | double | kids | minimal
 */
export function makeFrame(
  w: number,
  h: number,
  style: 'classic' | 'double' | 'kids' | 'minimal' = 'double',
  opts: { color?: string; accent?: string; inset?: number } = {},
): fabric.Group {
  const color = opts.color ?? '#7C4EC2';
  const accent = opts.accent ?? '#D0BCEF';
  const inset = opts.inset ?? 28;
  const parts: fabric.Object[] = [];

  const addRect = (x: number, y: number, rw: number, rh: number, sw: number, c: string, rx = 0) =>
    parts.push(
      new fabric.Rect({
        left: x,
        top: y,
        width: rw,
        height: rh,
        fill: 'transparent',
        stroke: c,
        strokeWidth: sw,
        rx,
        ry: rx,
        selectable: false,
        evented: false,
      }),
    );

  if (style === 'minimal') {
    addRect(inset, inset, w - inset * 2, h - inset * 2, 3, color, 6);
  } else if (style === 'classic') {
    addRect(inset, inset, w - inset * 2, h - inset * 2, 6, color, 4);
    addRect(inset + 10, inset + 10, w - (inset + 10) * 2, h - (inset + 10) * 2, 2, accent, 2);
  } else if (style === 'kids') {
    addRect(inset, inset, w - inset * 2, h - inset * 2, 8, color, 26);
    const dots = 14;
    for (let i = 0; i < dots; i++) {
      const t = i / (dots - 1);
      const r = 6;
      parts.push(
        new fabric.Circle({ left: inset + t * (w - inset * 2) - r, top: inset - r, radius: r, fill: accent, selectable: false, evented: false }),
        new fabric.Circle({ left: inset + t * (w - inset * 2) - r, top: h - inset - r, radius: r, fill: accent, selectable: false, evented: false }),
      );
    }
  } else {
    // double
    addRect(inset, inset, w - inset * 2, h - inset * 2, 5, color, 10);
    addRect(inset + 9, inset + 9, w - (inset + 9) * 2, h - (inset + 9) * 2, 2, accent, 6);
  }

  // گوشه‌های تزئینی
  const corners: Array<[number, number]> = [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ];
  for (const [cx, cy] of corners) {
    parts.push(
      new fabric.Circle({
        left: cx - 9,
        top: cy - 9,
        radius: 9,
        fill: style === 'kids' ? accent : color,
        selectable: false,
        evented: false,
      }),
      new fabric.Circle({
        left: cx - 4,
        top: cy - 4,
        radius: 4,
        fill: '#FFFFFF',
        selectable: false,
        evented: false,
      }),
    );
  }

  const group = new fabric.Group(parts, {
    left: 0,
    top: 0,
    selectable: true,
    evented: true,
    name: 'frame',
    borderColor: '#9B6FD8',
    cornerColor: '#7C4EC2',
  });
  return group;
}

/* ───────────────── ساعت آموزشی واقعی ───────────────── */

export interface ClockOptions {
  left?: number;
  top?: number;
  /** قطر ساعت بر حسب پیکسل */
  size?: number;
  hour?: number;
  minute?: number;
  face?: string;
  ring?: string;
  accent?: string;
  name?: string;
}

const FA_DIGITS = ['۱۲', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹', '۱۰', '۱۱'];

/**
 * ساعت عقربه‌ای واقعی: صفحه، ۶۰ تیک، ارقام فارسی و عقربه‌های ساعت و دقیقه
 * بر پایهٔ زمان داده‌شده. عقربه‌ها پس از گروه‌بندی قابل جابه‌جایی هستند.
 */
export function makeClock(opts: ClockOptions = {}): fabric.Group {
  const size = opts.size ?? 220;
  const R = size / 2;
  const hour = ((opts.hour ?? 3) % 12 + 12) % 12;
  const minute = Math.max(0, Math.min(59, Math.round(opts.minute ?? 0)));
  const face = opts.face ?? '#FFFFFF';
  const ring = opts.ring ?? '#14121A';
  const accent = opts.accent ?? '#EF6461';
  const parts: fabric.Object[] = [];

  // صفحهٔ ساعت
  parts.push(
    new fabric.Circle({
      radius: R,
      fill: face,
      stroke: ring,
      strokeWidth: Math.max(4, size * 0.022),
      originX: 'center',
      originY: 'center',
      left: R,
      top: R,
      name: 'clock-face',
    }),
  );

  // تیک‌های ریز (۴۸ تا)
  let minor = '';
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = ((i * 6 - 90) * Math.PI) / 180;
    const r1 = R - size * 0.035;
    const r2 = R - size * 0.015;
    minor += `M ${(R + r1 * Math.cos(a)).toFixed(2)} ${(R + r1 * Math.sin(a)).toFixed(2)} L ${(R + r2 * Math.cos(a)).toFixed(2)} ${(R + r2 * Math.sin(a)).toFixed(2)} `;
  }
  parts.push(
    new fabric.Path(minor, {
      fill: '',
      stroke: '#B9B4C7',
      strokeWidth: Math.max(1, size * 0.006),
      strokeLineCap: 'round',
      selectable: false,
      evented: false,
      name: 'ticks-minor',
    }),
  );

  // تیک‌های درشت (۱۲ تا)
  let major = '';
  for (let i = 0; i < 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const r1 = R - size * 0.075;
    const r2 = R - size * 0.02;
    major += `M ${(R + r1 * Math.cos(a)).toFixed(2)} ${(R + r1 * Math.sin(a)).toFixed(2)} L ${(R + r2 * Math.cos(a)).toFixed(2)} ${(R + r2 * Math.sin(a)).toFixed(2)} `;
  }
  parts.push(
    new fabric.Path(major, {
      fill: '',
      stroke: ring,
      strokeWidth: Math.max(2, size * 0.014),
      strokeLineCap: 'round',
      selectable: false,
      evented: false,
      name: 'ticks-major',
    }),
  );

  // ارقام فارسی
  const numR = R - size * 0.16;
  for (let i = 0; i < 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    parts.push(
      new fabric.Text(FA_DIGITS[i], {
        left: R + numR * Math.cos(a),
        top: R + numR * Math.sin(a),
        originX: 'center',
        originY: 'center',
        fontSize: Math.max(11, size * 0.085),
        fontFamily: 'Vazirmatn',
        fontWeight: 'bold',
        fill: ring,
        selectable: false,
        evented: false,
        name: `num-${i}`,
      }),
    );
  }

  // عقربهٔ ساعت
  const hAngle = (hour + minute / 60) * 30;
  parts.push(
    new fabric.Rect({
      left: R,
      top: R,
      width: Math.max(7, size * 0.038),
      height: R * 0.52,
      originX: 'center',
      originY: 'bottom',
      angle: hAngle,
      fill: accent,
      rx: 4,
      ry: 4,
      selectable: false,
      evented: false,
      name: 'hour-hand',
    }),
  );

  // عقربهٔ دقیقه
  const mAngle = minute * 6;
  parts.push(
    new fabric.Rect({
      left: R,
      top: R,
      width: Math.max(5, size * 0.026),
      height: R * 0.74,
      originX: 'center',
      originY: 'bottom',
      angle: mAngle,
      fill: ring,
      rx: 3,
      ry: 3,
      selectable: false,
      evented: false,
      name: 'minute-hand',
    }),
  );

  // سرعقربه
  parts.push(
    new fabric.Circle({
      radius: Math.max(6, size * 0.035),
      fill: accent,
      stroke: face,
      strokeWidth: 2,
      originX: 'center',
      originY: 'center',
      left: R,
      top: R,
      selectable: false,
      evented: false,
      name: 'clock-cap',
    }),
  );

  return new fabric.Group(parts, {
    left: opts.left ?? 120,
    top: opts.top ?? 120,
    name: opts.name ?? 'clock',
    borderColor: '#9B6FD8',
    cornerColor: '#7C4EC2',
    cornerStyle: 'circle',
    transparentCorners: false,
  });
}

/* ───────── جدول دهگان / صدگان / هزارگان (ارقام مکانی) ───────── */

export interface PlaceValueOptions {
  left?: number;
  top?: number;
  /** از چپ به راست؛ یکان همیشه ستون راست */
  columns?: string[];
  rows?: number;
  /** ردیف نمونهٔ پرشده (ارقام) */
  example?: string[];
  headerColor?: string;
  headerAlt?: string;
  name?: string;
}

export const PLACE_SETS: Array<{ id: string; label: string; columns: string[] }> = [
  { id: 'd3', label: 'جدول ۳ رقمی (صدگان)', columns: ['صدگان', 'دهگان', 'یکان'] },
  { id: 'd4', label: 'جدول ۴ رقمی (هزارگان)', columns: ['هزارگان', 'صدگان', 'دهگان', 'یکان'] },
  { id: 'd5', label: 'جدول ۵ رقمی', columns: ['ده‌هزارگان', 'هزارگان', 'صدگان', 'دهگان', 'یکان'] },
];

/** جدول ارقام مکانی — سرتیتر رنگی + سطرهای تمرین خالی */
export function makePlaceValueTable(opts: PlaceValueOptions = {}): fabric.Group {
  const columns = opts.columns ?? ['هزارگان', 'صدگان', 'دهگان', 'یکان'];
  const rows = Math.max(1, opts.rows ?? 2);
  const cellW = 116;
  const headerH = 58;
  const cellH = 76;
  const w = cellW * columns.length;
  const h = headerH + cellH * rows;
  const c1 = opts.headerColor ?? '#432A6B';
  const c2 = opts.headerAlt ?? '#7C4EC2';
  const parts: fabric.Object[] = [];

  columns.forEach((label, i) => {
    const x = i * cellW;
    // سرتیتر
    parts.push(
      new fabric.Rect({
        left: x,
        top: 0,
        width: cellW,
        height: headerH,
        fill: i % 2 === 0 ? c1 : c2,
        stroke: '#14121A',
        strokeWidth: 2,
        selectable: false,
        evented: false,
        name: `pv-head-${i}`,
      }),
      new fabric.Text(label, {
        left: x + cellW / 2,
        top: headerH / 2,
        originX: 'center',
        originY: 'center',
        fontSize: label.length > 6 ? 17 : 21,
        fontFamily: 'Vazirmatn',
        fontWeight: 'bold',
        fill: '#FFFFFF',
        selectable: false,
        evented: false,
        name: `pv-head-t-${i}`,
      }),
    );
    // سطرها
    for (let r = 0; r < rows; r++) {
      const y = headerH + r * cellH;
      parts.push(
        new fabric.Rect({
          left: x,
          top: y,
          width: cellW,
          height: cellH,
          fill: r === 0 && opts.example ? '#FFF9EE' : '#FFFFFF',
          stroke: '#14121A',
          strokeWidth: 2,
          selectable: false,
          evented: false,
          name: `pv-cell-${r}-${i}`,
        }),
      );
      if (r === 0 && opts.example?.[i]) {
        parts.push(
          new fabric.Text(opts.example[i], {
            left: x + cellW / 2,
            top: y + cellH / 2,
            originX: 'center',
            originY: 'center',
            fontSize: 40,
            fontFamily: 'Vazirmatn',
            fontWeight: 'bold',
            fill: c2,
            selectable: false,
            evented: false,
            name: `pv-example-${i}`,
          }),
        );
      }
    }
  });

  return new fabric.Group(parts, {
    left: opts.left ?? 120,
    top: opts.top ?? 240,
    name: opts.name ?? 'place-value-table',
    borderColor: '#9B6FD8',
    cornerColor: '#7C4EC2',
    cornerStyle: 'circle',
    transparentCorners: false,
  });
}
