/**
 * کتابخانهٔ تصاویر و تزئینات — SVG های برداری واقعی که به‌صورت
 * شیء قابل ویرایش (تغییر رنگ/اندازه/چرخش) به بوم اضافه می‌شوند.
 */
import { fabric } from 'fabric';

export type ClipCategory =
  | 'flower'
  | 'stationery'
  | 'book'
  | 'animal'
  | 'shape'
  | 'nature'
  | 'school'
  | 'kids';

export interface ClipItem {
  id: string;
  name: string;
  category: ClipCategory;
  svg: string;
}

export const CLIP_CATEGORIES: { id: ClipCategory; label: string }[] = [
  { id: 'flower', label: 'گل و گیاه' },
  { id: 'stationery', label: 'مداد و خودکار' },
  { id: 'book', label: 'کتاب و دفتر' },
  { id: 'animal', label: 'حیوانات کارتونی' },
  { id: 'shape', label: 'ستاره و قلب' },
  { id: 'nature', label: 'طبیعت' },
  { id: 'school', label: 'لوازم مدرسه' },
  { id: 'kids', label: 'کودکانه' },
];

const S = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">${body}</svg>`;

export const CLIPART: ClipItem[] = [
  // ── گل و گیاه ──
  {
    id: 'flower-1',
    name: 'گل شش‌پر',
    category: 'flower',
    svg: S(
      '<g><circle cx="50" cy="24" r="16" fill="#FF8FB1"/><circle cx="73" cy="38" r="16" fill="#FF6FA0"/><circle cx="66" cy="66" r="16" fill="#FF8FB1"/><circle cx="34" cy="66" r="16" fill="#FF6FA0"/><circle cx="27" cy="38" r="16" fill="#FF8FB1"/><circle cx="50" cy="50" r="16" fill="#FFB3C7"/><circle cx="50" cy="50" r="10" fill="#FFD166"/></g>',
    ),
  },
  {
    id: 'flower-2',
    name: 'لاله',
    category: 'flower',
    svg: S(
      '<g><path d="M50 92 C 48 70 48 60 50 52" stroke="#2D6A4F" stroke-width="5" fill="none"/><path d="M50 70 C 35 62 26 66 22 74 C 36 80 46 78 50 70 Z" fill="#40916C"/><path d="M28 14 C 22 30 26 48 50 56 C 74 48 78 30 72 14 C 66 24 58 30 50 30 C 42 30 34 24 28 14 Z" fill="#EF6461"/><path d="M36 16 C 38 34 44 46 50 52 C 56 46 62 34 64 16 C 58 26 54 30 50 30 C 46 30 42 26 36 16 Z" fill="#F4A261" opacity=".85"/></g>',
    ),
  },
  {
    id: 'leaf-1',
    name: 'برگ',
    category: 'flower',
    svg: S(
      '<g><path d="M12 76 C 10 34 46 6 88 8 C 84 52 50 84 12 76 Z" fill="#40916C"/><path d="M18 72 C 44 58 66 36 82 14" stroke="#1B4332" stroke-width="3" fill="none"/><path d="M34 62 L 30 44 M50 50 L 46 32 M62 38 L 62 22" stroke="#1B4332" stroke-width="2.5" fill="none"/></g>',
    ),
  },
  // ── مداد و خودکار ──
  {
    id: 'pencil-1',
    name: 'مداد',
    category: 'stationery',
    svg: S(
      '<g><rect x="40" y="10" width="20" height="58" rx="3" fill="#F2C14E"/><rect x="40" y="10" width="8" height="58" fill="#E9C46A"/><path d="M40 68 L50 86 L60 68 Z" fill="#F4E3C1"/><path d="M45 78 L50 86 L55 78 Z" fill="#2B2D42"/><rect x="40" y="4" width="20" height="8" rx="2" fill="#EF6461"/><rect x="40" y="2" width="20" height="4" rx="2" fill="#8D99AE"/></g>',
    ),
  },
  {
    id: 'pen-1',
    name: 'خودکار',
    category: 'stationery',
    svg: S(
      '<g><rect x="44" y="8" width="12" height="52" rx="4" fill="#457B9D"/><rect x="44" y="8" width="5" height="52" fill="#1D3557"/><path d="M44 60 L50 84 L56 60 Z" fill="#EDF2F4"/><path d="M47.5 74 L50 84 L52.5 74 Z" fill="#2B2D42"/><rect x="44" y="4" width="12" height="8" rx="3" fill="#E63946"/><rect x="56" y="14" width="4" height="26" rx="2" fill="#E63946"/></g>',
    ),
  },
  {
    id: 'crayon-1',
    name: 'ماژیک',
    category: 'stationery',
    svg: S(
      '<g><rect x="38" y="24" width="24" height="54" rx="4" fill="#5DDEFC"/><rect x="38" y="40" width="24" height="16" fill="#FFFFFF" opacity=".7"/><path d="M42 24 L50 6 L58 24 Z" fill="#FF5D8F"/><rect x="38" y="74" width="24" height="8" rx="3" fill="#14121A"/></g>',
    ),
  },
  // ── کتاب و دفتر ──
  {
    id: 'book-1',
    name: 'کتاب باز',
    category: 'book',
    svg: S(
      '<g><path d="M6 22 C 24 14 40 16 50 24 L50 84 C 40 76 24 74 6 82 Z" fill="#457B9D"/><path d="M94 22 C 76 14 60 16 50 24 L50 84 C 60 76 76 74 94 82 Z" fill="#1D3557"/><path d="M14 32 C 26 27 38 28 46 34 M14 44 C 26 39 38 40 46 46 M54 34 C 62 28 74 27 86 32 M54 46 C 62 40 74 39 86 44" stroke="#EDF2F4" stroke-width="3" fill="none"/></g>',
    ),
  },
  {
    id: 'notebook-1',
    name: 'دفتر',
    category: 'book',
    svg: S(
      '<g><rect x="22" y="12" width="60" height="76" rx="5" fill="#F1FAEE" stroke="#2B2D42" stroke-width="3"/><rect x="22" y="12" width="12" height="76" fill="#E63946"/><path d="M42 30 H72 M42 44 H72 M42 58 H72 M42 72 H64" stroke="#8D99AE" stroke-width="3"/><circle cx="28" cy="26" r="4" fill="#F1FAEE" stroke="#2B2D42" stroke-width="2"/><circle cx="28" cy="50" r="4" fill="#F1FAEE" stroke="#2B2D42" stroke-width="2"/><circle cx="28" cy="74" r="4" fill="#F1FAEE" stroke="#2B2D42" stroke-width="2"/></g>',
    ),
  },
  // ── حیوانات ──
  {
    id: 'cat-1',
    name: 'گربه',
    category: 'animal',
    svg: S(
      '<g><path d="M20 38 L16 12 L38 26 Z" fill="#8D99AE"/><path d="M80 38 L84 12 L62 26 Z" fill="#8D99AE"/><circle cx="50" cy="52" r="34" fill="#ADB5BD"/><circle cx="38" cy="46" r="5" fill="#14121A"/><circle cx="62" cy="46" r="5" fill="#14121A"/><path d="M50 56 L45 62 H55 Z" fill="#FF5D8F"/><path d="M50 62 C 46 68 40 68 36 64 M50 62 C 54 68 60 68 64 64" stroke="#14121A" stroke-width="2.5" fill="none"/><path d="M22 56 H8 M24 64 H10 M78 56 H92 M76 64 H90" stroke="#14121A" stroke-width="2.5"/></g>',
    ),
  },
  {
    id: 'bear-1',
    name: 'خرسی',
    category: 'animal',
    svg: S(
      '<g><circle cx="26" cy="26" r="14" fill="#A9745A"/><circle cx="74" cy="26" r="14" fill="#A9745A"/><circle cx="26" cy="26" r="7" fill="#E8B69A"/><circle cx="74" cy="26" r="7" fill="#E8B69A"/><circle cx="50" cy="54" r="34" fill="#C8926F"/><circle cx="38" cy="48" r="5" fill="#14121A"/><circle cx="62" cy="48" r="5" fill="#14121A"/><ellipse cx="50" cy="64" rx="14" ry="11" fill="#E8B69A"/><ellipse cx="50" cy="60" rx="6" ry="4.5" fill="#14121A"/><path d="M50 64 V70 M50 70 C 46 74 42 73 40 70 M50 70 C 54 74 58 73 60 70" stroke="#14121A" stroke-width="2.5" fill="none"/></g>',
    ),
  },
  {
    id: 'fish-1',
    name: 'ماهی',
    category: 'animal',
    svg: S(
      '<g><path d="M14 50 C 24 28 56 26 72 44 L92 26 L88 50 L92 74 L72 56 C 56 74 24 72 14 50 Z" fill="#5DDEFC"/><circle cx="34" cy="44" r="5" fill="#14121A"/><path d="M48 34 C 52 42 52 58 48 66" stroke="#1D3557" stroke-width="3" fill="none"/><path d="M60 40 C 64 46 64 54 60 60" stroke="#1D3557" stroke-width="3" fill="none"/></g>',
    ),
  },
  {
    id: 'butterfly-1',
    name: 'پروانه',
    category: 'animal',
    svg: S(
      '<g><ellipse cx="50" cy="52" rx="5" ry="26" fill="#2B2D42"/><path d="M46 34 C 30 12 8 16 10 38 C 12 56 34 56 46 50 Z" fill="#B797E5"/><path d="M54 34 C 70 12 92 16 90 38 C 88 56 66 56 54 50 Z" fill="#9B6FD8"/><path d="M46 56 C 32 60 20 74 30 84 C 42 92 48 76 48 64 Z" fill="#D0BCEF"/><path d="M54 56 C 68 60 80 74 70 84 C 58 92 52 76 52 64 Z" fill="#C0A3E8"/><circle cx="26" cy="34" r="5" fill="#FFD166"/><circle cx="74" cy="34" r="5" fill="#FFD166"/><path d="M47 28 C 44 18 40 14 36 12 M53 28 C 56 18 60 14 64 12" stroke="#2B2D42" stroke-width="2.5" fill="none"/></g>',
    ),
  },
  // ── اشکال تزئینی ──
  {
    id: 'star-1',
    name: 'ستاره',
    category: 'shape',
    svg: S('<path d="M50 6 L61 38 H95 L67 58 L77 92 L50 71 L23 92 L33 58 L5 38 H39 Z" fill="#FFD166" stroke="#F4A261" stroke-width="3"/>'),
  },
  {
    id: 'heart-1',
    name: 'قلب',
    category: 'shape',
    svg: S('<path d="M50 88 C 18 64 4 48 4 30 C 4 14 17 5 30 5 C 39 5 46 10 50 17 C 54 10 61 5 70 5 C 83 5 96 14 96 30 C 96 48 82 64 50 88 Z" fill="#EF6461"/>'),
  },
  {
    id: 'crown-1',
    name: 'تاج',
    category: 'shape',
    svg: S(
      '<g><path d="M10 74 L6 26 L30 46 L50 14 L70 46 L94 26 L90 74 Z" fill="#FFD166" stroke="#E9B949" stroke-width="3"/><rect x="10" y="74" width="80" height="12" rx="4" fill="#F4A261"/><circle cx="50" cy="14" r="6" fill="#EF6461"/><circle cx="6" cy="26" r="5" fill="#5DDEFC"/><circle cx="94" cy="26" r="5" fill="#5DDEFC"/></g>',
    ),
  },
  {
    id: 'rainbow-1',
    name: 'رنگین‌کمان',
    category: 'shape',
    svg: S(
      '<g fill="none" stroke-linecap="round"><path d="M10 78 A40 40 0 0 1 90 78" stroke="#EF6461" stroke-width="10"/><path d="M22 78 A28 28 0 0 1 78 78" stroke="#F4A261" stroke-width="10"/><path d="M34 78 A16 16 0 0 1 66 78" stroke="#5DDEFC" stroke-width="10"/><circle cx="14" cy="84" r="9" fill="#FFFFFF" stroke="#E4E4E4"/><circle cx="86" cy="84" r="9" fill="#FFFFFF" stroke="#E4E4E4"/></g>',
    ),
  },
  // ── طبیعت ──
  {
    id: 'sun-1',
    name: 'خورشید',
    category: 'nature',
    svg: S(
      '<g><circle cx="50" cy="50" r="22" fill="#FFD166"/><g stroke="#FFD166" stroke-width="6" stroke-linecap="round"><path d="M50 8 V20 M50 80 V92 M8 50 H20 M80 50 H92 M20 20 L28 28 M72 72 L80 80 M80 20 L72 28 M28 72 L20 80"/></g></g>',
    ),
  },
  {
    id: 'cloud-1',
    name: 'ابر',
    category: 'nature',
    svg: S(
      '<g><path d="M26 70 C 12 70 8 54 20 48 C 18 30 44 22 52 36 C 60 24 84 30 82 48 C 94 52 92 70 78 70 Z" fill="#E4E9F2"/><path d="M26 70 C 12 70 8 54 20 48 C 18 30 44 22 52 36" stroke="#B9C4DA" stroke-width="3" fill="none"/></g>',
    ),
  },
  {
    id: 'tree-1',
    name: 'درخت',
    category: 'nature',
    svg: S(
      '<g><rect x="44" y="56" width="12" height="34" rx="4" fill="#8B5E3C"/><circle cx="50" cy="38" r="26" fill="#2D6A4F"/><circle cx="30" cy="48" r="16" fill="#40916C"/><circle cx="70" cy="48" r="16" fill="#40916C"/><circle cx="50" cy="26" r="14" fill="#52B788"/></g>',
    ),
  },
  // ── لوازم مدرسه ──
  {
    id: 'ruler-1',
    name: 'خط‌کش',
    category: 'school',
    svg: S(
      '<g><rect x="8" y="38" width="84" height="26" rx="5" fill="#FFD166" stroke="#E9B949" stroke-width="3"/><path d="M20 38 V52 M32 38 V46 M44 38 V52 M56 38 V46 M68 38 V52 M80 38 V46" stroke="#2B2D42" stroke-width="3"/></g>',
    ),
  },
  {
    id: 'backpack-1',
    name: 'کیف مدرسه',
    category: 'school',
    svg: S(
      '<g><path d="M34 30 C 34 14 66 14 66 30" stroke="#1D3557" stroke-width="7" fill="none"/><rect x="18" y="30" width="64" height="56" rx="12" fill="#457B9D"/><rect x="18" y="52" width="64" height="10" fill="#1D3557"/><rect x="38" y="62" width="24" height="16" rx="5" fill="#E63946"/><circle cx="50" cy="40" r="6" fill="#F1FAEE"/></g>',
    ),
  },
  {
    id: 'globe-1',
    name: 'کرهٔ زمین',
    category: 'school',
    svg: S(
      '<g><circle cx="50" cy="50" r="38" fill="#457B9D"/><path d="M18 38 C 34 30 66 30 82 38 M14 56 C 36 64 64 64 86 56 M50 12 V88" stroke="#A8DADC" stroke-width="3" fill="none"/><path d="M30 26 C 40 34 38 46 30 52 C 24 44 24 34 30 26 Z M58 44 C 70 48 74 60 66 70 C 56 66 52 54 58 44 Z" fill="#2D6A4F"/></g>',
    ),
  },
  {
    id: 'apple-1',
    name: 'سیب',
    category: 'school',
    svg: S(
      '<g><path d="M50 26 C 40 16 20 22 18 42 C 16 64 34 88 50 84 C 66 88 84 64 82 42 C 80 22 60 16 50 26 Z" fill="#E63946"/><path d="M50 28 C 50 18 54 10 64 8" stroke="#8B5E3C" stroke-width="5" fill="none"/><path d="M52 20 C 62 12 76 14 78 24 C 68 30 56 28 52 20 Z" fill="#40916C"/></g>',
    ),
  },
  {
    id: 'music-1',
    name: 'نت موسیقی',
    category: 'school',
    svg: S(
      '<g><path d="M40 74 V22 L82 14 V66" stroke="#2B2D42" stroke-width="5" fill="none"/><ellipse cx="32" cy="76" rx="12" ry="9" fill="#2B2D42" transform="rotate(-15 32 76)"/><ellipse cx="74" cy="68" rx="12" ry="9" fill="#2B2D42" transform="rotate(-15 74 68)"/></g>',
    ),
  },
  // ── کودکانه ──
  {
    id: 'balloon-1',
    name: 'بادکنک',
    category: 'kids',
    svg: S(
      '<g><ellipse cx="50" cy="38" rx="28" ry="32" fill="#FF5D8F"/><path d="M50 70 L44 78 H56 Z" fill="#FF5D8F"/><path d="M50 78 C 44 88 56 94 50 99" stroke="#8D99AE" stroke-width="2.5" fill="none"/><ellipse cx="40" cy="28" rx="7" ry="10" fill="#FFFFFF" opacity=".55" transform="rotate(-20 40 28)"/></g>',
    ),
  },
  {
    id: 'gift-1',
    name: 'هدیه',
    category: 'kids',
    svg: S(
      '<g><rect x="14" y="42" width="72" height="44" rx="6" fill="#9B6FD8"/><rect x="10" y="30" width="80" height="16" rx="5" fill="#7C4EC2"/><rect x="44" y="30" width="12" height="56" fill="#FFD166"/><path d="M50 32 C 40 20 26 22 30 32 C 34 40 46 38 50 32 Z M50 32 C 60 20 74 22 70 32 C 66 40 54 38 50 32 Z" fill="#FFD166"/></g>',
    ),
  },
  {
    id: 'smiley-1',
    name: 'خنده',
    category: 'kids',
    svg: S(
      '<g><circle cx="50" cy="50" r="40" fill="#FFD166"/><circle cx="36" cy="42" r="5.5" fill="#14121A"/><circle cx="64" cy="42" r="5.5" fill="#14121A"/><path d="M30 58 C 38 72 62 72 70 58" stroke="#14121A" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="24" cy="56" r="6" fill="#FF8FB1" opacity=".8"/><circle cx="76" cy="56" r="6" fill="#FF8FB1" opacity=".8"/></g>',
    ),
  },
  {
    id: 'frame-corner-1',
    name: 'قاب گلدار',
    category: 'kids',
    svg: S(
      '<g><path d="M8 8 H92 V92 H8 Z" fill="none" stroke="#B797E5" stroke-width="6" stroke-dasharray="14 8"/><circle cx="8" cy="8" r="10" fill="#FF8FB1"/><circle cx="92" cy="8" r="10" fill="#FFD166"/><circle cx="8" cy="92" r="10" fill="#FFD166"/><circle cx="92" cy="92" r="10" fill="#FF8FB1"/></g>',
    ),
  },
];

/** بارگذاری SVG به‌صورت شیء fabric (قابل تغییر رنگ و اندازه) */
export function loadClipart(item: ClipItem): Promise<fabric.Object> {
  return new Promise((resolve, reject) => {
    fabric.loadSVGFromString(item.svg, (objects, options) => {
      const list = (objects ?? []).filter(Boolean) as fabric.Object[];
      if (!list.length) {
        reject(new Error(`خطا در پارس SVG: ${item.name}`));
        return;
      }
      const obj = fabric.util.groupSVGElements(list, options);
      resolve(obj);
    });
  });
}

export async function addClipartToCanvas(
  canvas: fabric.Canvas,
  item: ClipItem,
  center: { x: number; y: number },
): Promise<fabric.Object> {
  const obj = await loadClipart(item);
  obj.set({
    left: center.x,
    top: center.y,
    originX: 'center',
    originY: 'center',
    name: item.name,
  });
  if ((obj.width ?? 0) > 220) obj.scaleToWidth(200);
  else if ((obj.width ?? 0) < 80) obj.scaleToWidth(140);
  canvas.add(obj);
  canvas.setActiveObject(obj);
  canvas.requestRenderAll();
  return obj;
}
