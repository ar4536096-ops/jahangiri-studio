/** پنل صفحه — اندازه، پس‌زمینه، شبکه، حاشیه چاپ */
import { useRef } from 'react';
import { Image as ImageIcon, Grid3x3, Ruler, Trash2 } from 'lucide-react';
import { fabric } from 'fabric';
import type { PageSetup, PageSizeId } from '../../types';
import { useStudio } from '../StudioPage';

const SIZES: Record<Exclude<PageSizeId, 'custom'>, [number, number, string]> = {
  'A4-p': [794, 1123, 'A4 عمودی — ۲۱×۲۹٫۷ سانتی‌متر'],
  'A4-l': [1123, 794, 'A4 افقی — ۲۹٫۷×۲۱ سانتی‌متر'],
  'A3-p': [1123, 1587, 'A3 عمودی — ۲۹٫۷×۴۲ سانتی‌متر'],
  'A3-l': [1587, 1123, 'A3 افقی — ۴۲×۲۹٫۷ سانتی‌متر'],
  'A5-p': [559, 794, 'A5 عمودی — ۱۴٫۸×۲۱ سانتی‌متر'],
  'A5-l': [794, 559, 'A5 افقی — ۲۱×۱۴٫۸ سانتی‌متر'],
};

const BG_PRESETS = ['#FFFFFF', '#FFFDF7', '#F1EBF9', '#FFF0F6', '#F6FEFB', '#EDF2F4', '#FFF7E6', '#14121A'];

const pxToCm = (px: number) => Math.round((px * 2.54 * 100) / 96) / 100;
const cmToPx = (cm: number) => Math.round((cm * 96) / 2.54);

export default function PagePanel() {
  const { page, updatePage, canvas, commit, notify } = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);

  const setSize = (id: PageSizeId) => {
    if (id === 'custom') {
      updatePage({ size: 'custom' });
      return;
    }
    const [w, h] = SIZES[id];
    updatePage({ size: id, width: w, height: h });
    notify(`اندازه صفحه: ${SIZES[id][2].split(' — ')[0]}`);
  };

  const setCustomCm = (axis: 'w' | 'h', cm: number) => {
    if (!cm || cm <= 0 || cm > 200) return;
    const px = cmToPx(cm);
    updatePage({ size: 'custom', [axis === 'w' ? 'width' : 'height']: px } as Partial<PageSetup>);
  };

  const applyBgImage = (file: File) => {
    if (!canvas) return;
    const reader = new FileReader();
    reader.onload = () => {
      fabric.Image.fromURL(String(reader.result), (img) => {
        img.set({ left: 0, top: 0, selectable: false, evented: false, name: 'page-bg-image' });
        img.scaleToWidth(canvas.getWidth());
        canvas.setBackgroundImage(img, () => canvas.requestRenderAll());
        commit();
        notify('تصویر پس‌زمینه اعمال شد');
      });
    };
    reader.readAsDataURL(file);
  };

  const clearBgImage = () => {
    if (!canvas) return;
    canvas.backgroundImage = undefined;
    canvas.requestRenderAll();
    commit();
    notify('تصویر پس‌زمینه حذف شد');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <p className="section-title">مدیریت صفحه</p>

      {/* اندازه */}
      <div>
        <p className="section-title">اندازه صفحه</p>
        <div className="space-y-1.5">
          {(Object.keys(SIZES) as Array<Exclude<PageSizeId, 'custom'>>).map((id) => (
            <label
              key={id}
              className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 cursor-pointer transition text-xs font-bold ${
                page.size === id ? 'bg-lilac-600 text-white shadow-soft' : 'bg-lilac-50 hover:bg-lilac-100'
              }`}
            >
              <input
                type="radio"
                name="page-size"
                checked={page.size === id}
                onChange={() => setSize(id)}
                className="sr-only"
              />
              <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center">
                {page.size === id && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
              {SIZES[id][2]}
            </label>
          ))}
          <div
            className={`rounded-xl px-3.5 py-2.5 transition text-xs font-bold ${
              page.size === 'custom' ? 'bg-lilac-600 text-white' : 'bg-lilac-50'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center">
                {page.size === 'custom' && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
              اندازهٔ سفارشی
            </div>
            <div className="grid grid-cols-2 gap-2" dir="ltr">
              <label className={`text-[10px] ${page.size === 'custom' ? 'text-white/80' : 'text-ink/50'}`}>
                عرض (سانتی‌متر)
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={0.5}
                  defaultValue={pxToCm(page.width)}
                  key={`w-${page.width}`}
                  onBlur={(e) => setCustomCm('w', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs text-ink bg-white border border-lilac-200 outline-none focus:border-lilac-500"
                />
              </label>
              <label className={`text-[10px] ${page.size === 'custom' ? 'text-white/80' : 'text-ink/50'}`}>
                ارتفاع (سانتی‌متر)
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={0.5}
                  defaultValue={pxToCm(page.height)}
                  key={`h-${page.height}`}
                  onBlur={(e) => setCustomCm('h', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg px-2 py-1.5 text-xs text-ink bg-white border border-lilac-200 outline-none focus:border-lilac-500"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* پس‌زمینه */}
      <div>
        <p className="section-title">رنگ پس‌زمینه</p>
        <div className="flex flex-wrap gap-2 items-center">
          {BG_PRESETS.map((c) => (
            <button
              key={c}
              onClick={() => updatePage({ background: c })}
              className={`w-8 h-8 rounded-lg border-2 transition hover:scale-110 ${
                page.background.toUpperCase() === c.toUpperCase()
                  ? 'border-lilac-600 ring-2 ring-lilac-200 scale-110'
                  : 'border-lilac-100 shadow-soft'
              }`}
              style={{ background: c }}
              aria-label={`پس‌زمینه ${c}`}
            />
          ))}
          <label className="w-8 h-8 rounded-lg border-2 border-dashed border-lilac-300 flex items-center justify-center text-xs font-black text-lilac-600 cursor-pointer hover:bg-lilac-50">
            +
            <input
              type="color"
              className="sr-only"
              value={page.background}
              onChange={(e) => updatePage({ background: e.target.value })}
            />
          </label>
        </div>
      </div>

      {/* تصویر پس‌زمینه */}
      <div>
        <p className="section-title">تصویر پس‌زمینه</p>
        <div className="flex gap-2">
          <button className="btn btn-soft flex-1 !py-2 text-xs" onClick={() => fileRef.current?.click()}>
            <ImageIcon className="w-4 h-4" /> انتخاب تصویر
          </button>
          <button className="btn btn-danger !py-2 text-xs" onClick={clearBgImage} title="حذف تصویر پس‌زمینه">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) applyBgImage(f);
            e.target.value = '';
          }}
        />
      </div>

      {/* راهنماها */}
      <div className="space-y-3">
        <p className="section-title">راهنماها و شبکه</p>
        <label className="flex items-center justify-between rounded-xl bg-lilac-50 px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs font-bold flex items-center gap-2">
            <Grid3x3 className="w-4 h-4 text-lilac-600" /> نمایش شبکه
          </span>
          <input
            type="checkbox"
            checked={page.showGrid}
            onChange={(e) => updatePage({ showGrid: e.target.checked })}
            className="w-4 h-4 accent-lilac-600"
          />
        </label>
        {page.showGrid && (
          <div>
            <p className="text-[10px] text-ink/50 mb-1.5 font-bold">
              فاصلهٔ شبکه: {page.gridSize} پیکسل ({pxToCm(page.gridSize)} سانتی‌متر)
            </p>
            <input
              type="range"
              min={10}
              max={96}
              step={2}
              value={page.gridSize}
              onChange={(e) => updatePage({ gridSize: Number(e.target.value) })}
              className="w-full accent-lilac-600"
            />
          </div>
        )}
        <label className="flex items-center justify-between rounded-xl bg-lilac-50 px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs font-bold flex items-center gap-2">
            <Ruler className="w-4 h-4 text-lilac-600" /> محدودهٔ چاپ
          </span>
          <input
            type="checkbox"
            checked={page.showPrintArea}
            onChange={(e) => updatePage({ showPrintArea: e.target.checked })}
            className="w-4 h-4 accent-lilac-600"
          />
        </label>
        {page.showPrintArea && (
          <div>
            <p className="text-[10px] text-ink/50 mb-1.5 font-bold">
              حاشیه: {pxToCm(page.margin)} سانتی‌متر
            </p>
            <input
              type="range"
              min={0}
              max={113}
              value={page.margin}
              onChange={(e) => updatePage({ margin: Number(e.target.value) })}
              className="w-full accent-lilac-600"
            />
          </div>
        )}
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        راهنماها فقط برای طراحی‌اند و در خروجی PDF/PNG چاپ نمی‌شوند.
      </p>
    </div>
  );
}
