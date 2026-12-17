/** فونت‌های فارسی و انگلیسی + تضمین لود شدن قبل از رندر/خروجی */

export interface FontDef {
  id: string;
  label: string;
  /** مقدار قابل استفاده در ctx.font / fabric */
  css: string;
  category: 'fa' | 'en';
}

export const FONTS: FontDef[] = [
  { id: 'Vazirmatn', label: 'وزیرمتن (پیشنهادی)', css: 'Vazirmatn', category: 'fa' },
  { id: 'Lalezar', label: 'لاله‌زار (تیتر)', css: 'Lalezar', category: 'fa' },
  { id: 'Noto Nastaliq Urdu', label: 'نستعلیق', css: 'Noto Nastaliq Urdu', category: 'fa' },
  { id: 'Tahoma', label: 'تاهوما', css: 'Tahoma', category: 'fa' },
  { id: 'Arial', label: 'آریال (انگلیسی)', css: 'Arial', category: 'en' },
  { id: 'Georgia', label: 'جورجیا', css: 'Georgia', category: 'en' },
  { id: 'Impact', label: 'ایمپکت (تیتر)', css: 'Impact', category: 'en' },
  { id: 'Courier New', label: 'کوریه (کدنویسی)', css: 'Courier New', category: 'en' },
];

const loaded = new Set<string>();

/** لود یک فونت خاص در صورت نیاز */
export async function ensureFont(id: string): Promise<void> {
  if (loaded.has(id)) return;
  try {
    await document.fonts.load(`16px "${id}"`);
    await document.fonts.load(`bold 16px "${id}"`);
    loaded.add(id);
  } catch {
    /* فونت سیستمی — نیاز به لود ندارد */
    loaded.add(id);
  }
}

export async function ensureFonts(ids: string[]): Promise<void> {
  await Promise.all(ids.map(ensureFont));
}

/** لود همهٔ فونت‌های فهرست (برای خروجی و پیش‌نمایش قالب‌ها) */
export async function ensureAllFonts(): Promise<void> {
  await ensureFonts(FONTS.map((f) => f.id));
}

export function fontById(id: string): FontDef {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}
