/** پنل ویژگی‌ها — کنترل دقیق عنصر(ها)ی انتخابی */
import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  CopyPlus,
  FlipHorizontal2,
  Group,
  Images,
  Italic,
  Bold,
  Lock,
  Trash2,
  Unlock,
  Ungroup,
} from 'lucide-react';
import { fabric } from 'fabric';
import { FONTS } from '../../lib/fonts';
import { removeImageBackground } from '../../lib/smart';
import { alignActive, duplicateActive, groupActive, isLocked, reorderActive, toggleLockActive, ungroupActive, typeLabel, type AlignKind, type Order } from '../canvas/canvasUtils';
import { useStudio } from '../StudioPage';

const isTextObj = (o: fabric.Object) => {
  const t = (o.type ?? '').toLowerCase();
  return t === 'i-text' || t === 'textbox' || t === 'text';
};

export default function PropertiesPanel() {
  const { canvas, selection, commit, refreshSelection, notify, setTool } = useStudio();
  const [removing, setRemoving] = useState(false);
  if (!canvas || !selection.length) return null;

  const o = selection[0];
  const multi = selection.length > 1;
  const isText = isTextObj(o);
  const isImage = (o.type ?? '').toLowerCase() === 'image';
  const locked = isLocked(o);

  const setAny = (obj: fabric.Object, key: string, value: unknown): void => {
    (obj as unknown as { set: (k: string, v: unknown) => unknown }).set(key, value);
  };

  const apply = (fn: (obj: fabric.Object) => void) => {
    selection.forEach((obj) => {
      fn(obj);
      obj.setCoords();
    });
    canvas.requestRenderAll();
    refreshSelection();
  };

  const doCommit = () => {
    commit();
    refreshSelection();
  };

  const act = (fn: () => void) => {
    fn();
    canvas.requestRenderAll();
    doCommit();
  };

  const actualW = Math.round((o.width ?? 0) * (o.scaleX ?? 1));
  const actualH = Math.round((o.height ?? 0) * (o.scaleY ?? 1));

  const setActualSize = (axis: 'w' | 'h', value: number) => {
    if (!value || value <= 0) return;
    apply((obj) => {
      if (axis === 'w') {
        const w = obj.width || 1;
        obj.set('scaleX', value / w);
      } else {
        const h = obj.height || 1;
        obj.set('scaleY', value / h);
      }
    });
  };

  const numRow = (label: string, value: number, onChange: (v: number) => void, onBlur = doCommit) => (
    <label className="block">
      <span className="text-[10px] font-bold text-ink/50">{label}</span>
      <input
        type="number"
        className="input !py-1.5 !px-2 text-xs mt-0.5"
        value={Number.isFinite(value) ? Math.round(value) : 0}
        onChange={(e) => onChange(Number(e.target.value))}
        onBlur={onBlur}
      />
    </label>
  );

  const colorRow = (label: string, value: string, onPick: (v: string) => void) => (
    <label className="flex items-center justify-between gap-2 rounded-lg bg-lilac-50 px-2.5 py-1.5">
      <span className="text-[10px] font-bold text-ink/55">{label}</span>
      <span className="flex items-center gap-1.5">
        <span className="text-[10px] font-mono text-ink/40">{value?.toString().slice(0, 7)}</span>
        <input
          type="color"
          className="w-7 h-7 rounded-md border border-lilac-200 bg-white cursor-pointer p-0.5"
          value={typeof value === 'string' && value.startsWith('#') ? value : '#000000'}
          onChange={(e) => onPick(e.target.value)}
          onBlur={doCommit}
        />
      </span>
    </label>
  );

  const doDuplicate = () => duplicateActive(canvas, 26, doCommit);
  const doDelete = () => {
    canvas.getActiveObjects().forEach((obj) => canvas.remove(obj));
    canvas.discardActiveObject();
    notify('عنصر حذف شد');
  };

  const doRemoveBg = () => {
    const imgObj = selection.find((obj) => (obj.type ?? '').toLowerCase() === 'image');
    if (!imgObj) return;
    const img = imgObj as fabric.Image;
    const el = img.getElement() as HTMLImageElement;
    setRemoving(true);
    try {
      const url = removeImageBackground(el, 46);
      fabric.Image.fromURL(url, (fresh) => {
        fresh.set({
          left: img.left,
          top: img.top,
          angle: img.angle,
          scaleX: img.scaleX,
          scaleY: img.scaleY,
          flipX: img.flipX,
          flipY: img.flipY,
          originX: img.originX,
          originY: img.originY,
          name: img.name,
          borderColor: '#9B6FD8',
          cornerColor: '#7C4EC2',
          cornerStyle: 'circle',
        });
        canvas.remove(img);
        canvas.add(fresh);
        canvas.setActiveObject(fresh);
        canvas.requestRenderAll();
        doCommit();
        notify('پس‌زمینهٔ تصویر حذف شد');
      });
    } catch {
      notify('خطا در پردازش تصویر', 'err');
    } finally {
      setRemoving(false);
    }
  };

  const shadowOn = !!o.shadow;

  return (
    <div className="card p-4 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="section-title !mb-0">
          ویژگی‌ها — {typeLabel(o)}
          {multi && <span className="text-lilac-600"> × {selection.length}</span>}
        </p>
        <div className="flex gap-1">
          <button className="btn btn-ghost !p-1.5" title="قفل/باز" onClick={() => act(() => toggleLockActive(canvas))}>
            {locked ? <Lock className="w-4 h-4 text-red-500" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button className="btn btn-ghost !p-1.5" title="تکثیر (Ctrl+D)" onClick={() => act(() => doDuplicate())}>
            <Copy className="w-4 h-4" />
          </button>
          <button className="btn btn-ghost !p-1.5 text-red-500" title="حذف (Delete)" onClick={() => act(doDelete)}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* موقعیت و اندازه */}
      <div className="grid grid-cols-4 gap-2">
        {numRow('X', o.left ?? 0, (v) => apply((obj) => obj.set('left', v)))}
        {numRow('Y', o.top ?? 0, (v) => apply((obj) => obj.set('top', v)))}
        {numRow('عرض', actualW, (v) => setActualSize('w', v))}
        {numRow('ارتفاع', actualH, (v) => setActualSize('h', v))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[10px] font-bold text-ink/50">چرخش: {Math.round(o.angle ?? 0)}°</span>
          <input
            type="range"
            min={0}
            max={360}
            value={Math.round(o.angle ?? 0)}
            onChange={(e) => apply((obj) => obj.set('angle', Number(e.target.value)))}
            onPointerUp={doCommit}
            className="w-full accent-lilac-600 mt-1"
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-bold text-ink/50">شفافیت: {Math.round((o.opacity ?? 1) * 100)}٪</span>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round((o.opacity ?? 1) * 100)}
            onChange={(e) => apply((obj) => obj.set('opacity', Number(e.target.value) / 100))}
            onPointerUp={doCommit}
            className="w-full accent-lilac-600 mt-1"
          />
        </label>
      </div>

      {/* رنگ‌ها */}
      <div className="space-y-1.5">
        {!multi && colorRow('رنگ داخلی', (o.fill as string) ?? '', (v) => apply((obj) => obj.set('fill', v)))}
        {colorRow('رنگ خط', (o.stroke as string) ?? '', (v) => apply((obj) => obj.set('stroke', v)))}
        <label className="flex items-center justify-between gap-2 rounded-lg bg-lilac-50 px-2.5 py-1.5">
          <span className="text-[10px] font-bold text-ink/55">ضخامت خط</span>
          <input
            type="range"
            min={0}
            max={30}
            value={Math.round(o.strokeWidth ?? 0)}
            onChange={(e) => apply((obj) => obj.set('strokeWidth', Number(e.target.value)))}
            onPointerUp={doCommit}
            className="w-28 accent-lilac-600"
          />
        </label>
      </div>

      {/* کنترل‌های متن */}
      {isText && !multi && (
        <div className="space-y-2.5 rounded-xl bg-lilac-50 p-3">
          <p className="section-title !mb-1">متن</p>
          <select
            className="input !py-2 text-xs"
            value={(o as fabric.IText).fontFamily ?? 'Vazirmatn'}
            onChange={(e) => apply((obj) => setAny(obj, 'fontFamily', e.target.value))}
            onBlur={doCommit}
          >
            {FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            {numRow('اندازه فونت', (o as fabric.IText).fontSize ?? 24, (v) =>
              apply((obj) => setAny(obj, 'fontSize', Math.max(6, v))),
            )}
            <label className="block">
              <span className="text-[10px] font-bold text-ink/50">فاصلهٔ خطوط</span>
              <input
                type="range"
                min={80}
                max={320}
                value={Math.round(((o as fabric.IText).lineHeight ?? 1.5) * 100)}
                onChange={(e) => apply((obj) => setAny(obj, 'lineHeight', Number(e.target.value) / 100))}
                onPointerUp={doCommit}
                className="w-full accent-lilac-600 mt-1.5"
              />
            </label>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              className={`btn !py-1.5 !px-2.5 text-xs ${((o as fabric.IText).fontWeight ?? 'normal') === 'bold' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() =>
                act(() =>
                  apply((obj) =>
                    setAny(obj, 'fontWeight', ((obj as fabric.IText).fontWeight ?? 'normal') === 'bold' ? 'normal' : 'bold'),
                  ),
                )
              }
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              className={`btn !py-1.5 !px-2.5 text-xs ${((o as fabric.IText).fontStyle ?? 'normal') === 'italic' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() =>
                act(() =>
                  apply((obj) =>
                    setAny(obj, 'fontStyle', ((obj as fabric.IText).fontStyle ?? 'normal') === 'italic' ? 'normal' : 'italic'),
                  ),
                )
              }
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-5 bg-lilac-200" />
            {(
              [
                ['right', AlignRight],
                ['center', AlignCenter],
                ['left', AlignLeft],
              ] as const
            ).map(([al, Icon]) => (
              <button
                key={al}
                className={`btn !py-1.5 !px-2.5 text-xs ${(o as fabric.IText).textAlign === al ? 'btn-primary' : 'btn-soft'}`}
                onClick={() => act(() => apply((obj) => setAny(obj, 'textAlign', al)))}
                title={`تراز ${al === 'right' ? 'راست' : al === 'left' ? 'چپ' : 'وسط'}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
            <div className="w-px h-5 bg-lilac-200" />
            <button
              className={`btn !py-1.5 !px-2.5 text-xs ${shadowOn ? 'btn-primary' : 'btn-soft'}`}
              title="سایهٔ متن"
              onClick={() =>
                act(() =>
                  apply((obj) =>
                    setAny(
                      obj,
                      'shadow',
                      shadowOn
                        ? null
                        : new fabric.Shadow({ color: 'rgba(20,18,26,0.35)', blur: 8, offsetX: 2, offsetY: 3 }),
                    ),
                  ),
                )
              }
            >
              سایه
            </button>
            <label className="btn !py-1.5 !px-2.5 text-xs btn-soft cursor-pointer" title="فاصلهٔ حروف">
              فاصله
              <input
                type="range"
                min={-60}
                max={200}
                value={(o as fabric.IText).charSpacing ?? 0}
                onChange={(e) => apply((obj) => setAny(obj, 'charSpacing', Number(e.target.value)))}
                onPointerUp={doCommit}
                className="w-16 accent-lilac-600"
              />
            </label>
          </div>

          <p className="text-[10px] text-ink/45">برای ویرایش متن: دو کلیک روی متن در صفحه.</p>
        </div>
      )}

      {/* تصویر */}
      {isImage && (
        <div className="space-y-2">
          <button className="btn btn-soft w-full !py-2 text-xs" onClick={doRemoveBg} disabled={removing}>
            <Images className="w-4 h-4" />
            {removing ? 'در حال پردازش…' : 'حذف پس‌زمینهٔ تصویر'}
          </button>
          <button
            className="btn btn-ghost w-full !py-2 text-xs"
            onClick={() =>
              act(() =>
                apply((obj) => {
                  const img = obj as fabric.Image;
                  img.set('flipX', !img.flipX);
                }),
              )
            }
          >
            <FlipHorizontal2 className="w-4 h-4" /> آینه
          </button>
        </div>
      )}

      {/* تراز چندتایی */}
      {multi && (
        <div>
          <p className="section-title">تراز عناصر</p>
          <div className="grid grid-cols-6 gap-1.5">
            {(
              [
                ['right', '→', 'راست'],
                ['center-h', '↔', 'وسط افقی'],
                ['left', '←', 'چپ'],
                ['top', '↑', 'بالا'],
                ['center-v', '↕', 'وسط عمودی'],
                ['bottom', '↓', 'پایین'],
              ] as Array<[AlignKind, string, string]>
            ).map(([k, glyph, title]) => (
              <button
                key={k}
                className="btn btn-soft !px-0 !py-1.5 text-sm"
                title={title}
                onClick={() => act(() => alignActive(canvas, k))}
              >
                {glyph}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* لایه‌ها و گروه */}
      <div className="space-y-2">
        <p className="section-title !mb-1">ترتیب لایه</p>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ['front', 'ابتدایی'],
              ['forward', 'جلوتر'],
              ['backward', 'عقب‌تر'],
              ['back', 'انتهایی'],
            ] as [Order, string][]
          ).map(([k, label]) => (
            <button key={k} className="btn btn-soft !px-1 !py-1.5 text-[10px]" onClick={() => act(() => reorderActive(canvas, k))}>
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            className={`btn !py-2 text-xs ${multi ? 'btn-primary' : 'btn-soft'}`}
            disabled={!multi}
            onClick={() => act(() => groupActive(canvas))}
          >
            <Group className="w-4 h-4" /> گروه
          </button>
          <button
            className={`btn !py-2 text-xs ${o.type === 'group' ? 'btn-primary' : 'btn-soft'}`}
            disabled={o.type !== 'group'}
            onClick={() => act(() => ungroupActive(canvas))}
          >
            <Ungroup className="w-4 h-4" /> جداسازی
          </button>
        </div>
      </div>

      <p className="text-[10px] text-ink/40 leading-5">
        <CopyPlus className="w-3 h-3 inline" /> Ctrl+D تکثیر · Ctrl+G گروه · Delete حذف · کلیدهای جهت‌دار جابه‌جایی
      </p>
    </div>
  );
}
