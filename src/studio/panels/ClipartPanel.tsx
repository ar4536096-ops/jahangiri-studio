/** پنل تصاویر و تزئینات — کلیپ‌آرت برداری + آپلود تصویر شخصی */
import { useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { CLIPART, CLIP_CATEGORIES, addClipartToCanvas, type ClipCategory, type ClipItem } from '../../lib/clipart';
import { useStudio } from '../StudioPage';

export default function ClipartPanel() {
  const { canvas, commit, refreshSelection, addImageObject, notify } = useStudio();
  const [cat, setCat] = useState<ClipCategory | 'all'>('all');
  const fileRef = useRef<HTMLInputElement>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const items = useMemo(
    () => (cat === 'all' ? CLIPART : CLIPART.filter((i) => i.category === cat)),
    [cat],
  );

  const add = async (item: ClipItem) => {
    if (!canvas) return;
    setBusyId(item.id);
    try {
      const center = { x: canvas.getWidth() / 2, y: canvas.getHeight() / 2 };
      await addClipartToCanvas(canvas, item, center);
      commit();
      refreshSelection();
      notify(`«${item.name}» اضافه شد`);
    } catch {
      notify('خطا در افزودن تصویر', 'err');
    } finally {
      setBusyId(null);
    }
  };

  const onUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify('فایل تصویری انتخاب کنید', 'err');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      notify('حجم تصویر حداکثر ۶ مگابایت', 'err');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => addImageObject(String(reader.result), file.name.replace(/\.[^.]+$/, ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <p className="section-title">کتابخانه تصاویر و تزئینات</p>

      <button className="btn btn-soft w-full py-3" onClick={() => fileRef.current?.click()}>
        <Upload className="w-4 h-4" /> آپلود تصویر شخصی
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap gap-1.5">
        <button
          className={`text-xs font-bold rounded-full px-3 py-1.5 transition ${
            cat === 'all' ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-800 hover:bg-lilac-200'
          }`}
          onClick={() => setCat('all')}
        >
          همه ({CLIPART.length})
        </button>
        {CLIP_CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`text-xs font-bold rounded-full px-3 py-1.5 transition ${
              cat === c.id ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-800 hover:bg-lilac-200'
            }`}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => void add(item)}
            disabled={busyId === item.id}
            title={item.name}
            className="card p-2.5 flex flex-col items-center gap-1.5 hover:border-lilac-300 hover:shadow-pop transition disabled:opacity-50"
          >
            <div
              className="w-full h-14 flex items-center justify-center"
              dangerouslySetInnerHTML={{ __html: item.svg.replace(/width="100" height="100"/, 'width="52" height="52"') }}
            />
            <span className="text-[10px] font-bold text-ink/60 leading-none">{item.name}</span>
          </button>
        ))}
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        همهٔ تصاویر برداری (SVG) هستند؛ پس بدون افت کیفیت بزرگ می‌شوند و رنگشان را می‌توانید از پنل ویژگی‌ها عوض کنید.
      </p>
    </div>
  );
}
