/** ابزارهای رنگ + پیشنهاد ترکیب رنگ (کاملاً الگوریتمی و واقعی) */
import type { Palette } from '../types';

export type { Palette };

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '').trim();
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function hslOf(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

/** روشنایی نسبی (YIQ) برای انتخاب رنگ خوانا روی پس‌زمینه */
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

export function readableOn(bg: string): string {
  return luminance(bg) > 140 ? '#14121A' : '#FFFFFF';
}

/** پالت‌های حرفه‌ای آماده */
const CURATED: Palette[] = [
  { id: 'royal', name: 'بنفش سلطنتی', colors: ['#432A6B', '#7C4EC2', '#B797E5', '#F1EBF9', '#14121A'] },
  { id: 'sakura', name: 'یاسی بهاری', colors: ['#D0BCEF', '#9B6FD8', '#FFD6E7', '#FFF0F6', '#523285'] },
  { id: 'ocean', name: 'آبی مدرسه', colors: ['#1D3557', '#457B9D', '#A8DADC', '#F1FAEE', '#E63946'] },
  { id: 'sunset', name: 'غروب گرم', colors: ['#E63946', '#F4A261', '#E9C46A', '#2A9D8F', '#264653'] },
  { id: 'garden', name: 'باغ سبز', colors: ['#2D6A4F', '#40916C', '#74C69D', '#D8F3DC', '#1B4332'] },
  { id: 'candy', name: 'شیرین کودکانه', colors: ['#FF5D8F', '#FF9E00', '#5DDEFC', '#A66DD4', '#FFF3B0'] },
  { id: 'paper', name: 'کاغذ کلاسیک', colors: ['#2B2D42', '#8D99AE', '#EDF2F4', '#D90429', '#FFFFFF'] },
  { id: 'persian', name: 'ایرانی', colors: ['#00A6A6', '#EF6461', '#F2C14E', '#3D405B', '#F4F1DE'] },
  { id: 'night', name: 'شب کهکشانی', colors: ['#14121A', '#432A6B', '#9B6FD8', '#E4D9F5', '#FFD6E7'] },
  { id: 'mint', name: 'نعنایی', colors: ['#2EC4B6', '#FF9F1C', '#E71D36', '#FDFFFC', '#011627'] },
];

export function getPalettes(): Palette[] {
  return CURATED;
}

/** ترکیب رنگ هارمونیک از یک رنگ پایه (مکمل، تریاد، مشابه) */
export function harmonize(base: string): { complementary: string[]; triadic: string[]; analogous: string[] } {
  const { h, s, l } = hslOf(base);
  return {
    complementary: [base, hslToHex(h + 180, s, l), hslToHex(h, Math.max(20, s - 30), Math.min(92, l + 30)), hslToHex(h + 180, Math.min(80, s + 10), Math.min(30, l - 20))],
    triadic: [base, hslToHex(h + 120, s, l), hslToHex(h + 240, s, l), hslToHex(h + 60, Math.min(70, s), Math.min(90, l + 25))],
    analogous: [hslToHex(h - 30, s, l), base, hslToHex(h + 30, s, l), hslToHex(h + 60, Math.max(25, s - 15), Math.min(88, l + 18))],
  };
}

/** رنگ‌های مناسب برای متن روی پس‌زمینهٔ معین */
export function textColorsFor(bg: string): string[] {
  const base = readableOn(bg);
  const { h } = hslOf(bg);
  return [base, hslToHex(h, 60, 35), hslToHex(h + 180, 55, 30), '#7C4EC2'];
}

/** پیشنهاد رنگ عنصر از روی پس‌زمینهٔ صفحه */
export function suggestElementColors(pageBg: string): string[] {
  const { h } = hslOf(pageBg);
  return [
    hslToHex(h + 210, 55, 42),
    hslToHex(h + 330, 62, 58),
    hslToHex(h + 45, 72, 55),
    hslToHex(h + 150, 45, 40),
    readableOn(pageBg),
  ];
}
