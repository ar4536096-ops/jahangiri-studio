/** دیالوگ خروجی — PDF چاپی، PNG، JPG، چاپ مستقیم و ذخیرهٔ فایل پروژه */
import { useState } from 'react';
import { FileJson, FileType2, ImageDown, Loader2, Printer, X } from 'lucide-react';
import {
  downloadJPG,
  downloadPDF,
  downloadPNG,
  printCanvas,
} from '../../lib/export';
import { downloadProjectFile } from '../../lib/storage';
import { SERIALIZE_PROPS } from '../../lib/history';
import { useStudio } from '../StudioPage';

interface Props {
  onClose: () => void;
}

type Fmt = 'pdf' | 'png' | 'jpg' | 'print' | 'file';

const FORMATS: Array<{ id: Fmt; label: string; desc: string; icon: typeof FileType2 }> = [
  { id: 'pdf', label: 'PDF با کیفیت چاپ', desc: 'اندازهٔ واقعی صفحه بر حسب میلی‌متر', icon: FileType2 },
  { id: 'png', label: 'PNG باکیفیت', desc: 'برای شبکه‌های اجتماعی و ویرایش بعدی', icon: ImageDown },
  { id: 'jpg', label: 'JPG', desc: 'حجم کمتر، مناسب چاپ سریع', icon: ImageDown },
  { id: 'print', label: 'چاپ مستقیم', desc: 'پیش‌نمایش و چاپ از پرینتر', icon: Printer },
  { id: 'file', label: 'ذخیرهٔ فایل پروژه', desc: 'برای انتقال یا بایگانی ویرایش‌پذیر', icon: FileJson },
];

export default function ExportDialog({ onClose }: Props) {
  const { canvas, project, page, saveNow, notify } = useStudio();
  const [fmt, setFmt] = useState<Fmt>('pdf');
  const [mult, setMult] = useState(3);
  const [busy, setBusy] = useState(false);
  const [filename, setFilename] = useState(project.name || 'jahangiri-studio');

  const safeName = filename.trim().replace(/[^\w؀-ۿ\- .]+/g, '_') || 'jahangiri-studio';

  const run = async () => {
    if (!canvas) return;
    setBusy(true);
    try {
      switch (fmt) {
        case 'pdf':
          await downloadPDF(canvas, safeName, page.width, page.height, 4);
          notify('PDF ذخیره شد ✓');
          break;
        case 'png':
          await downloadPNG(canvas, safeName, mult);
          notify('PNG ذخیره شد ✓');
          break;
        case 'jpg':
          await downloadJPG(canvas, safeName, mult);
          notify('JPG ذخیره شد ✓');
          break;
        case 'print':
          await printCanvas(canvas, page.width, page.height);
          notify('پنجرهٔ چاپ باز شد');
          break;
        case 'file': {
          const json = JSON.stringify(canvas.toJSON(SERIALIZE_PROPS));
          saveNow();
          downloadProjectFile({ ...project, page, canvas: json });
          notify('فایل پروژه ذخیره شد ✓');
          break;
        }
      }
      if (fmt !== 'file') onClose();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'خطا در تولید خروجی', 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-lilac-100">
          <h2 className="font-black flex items-center gap-2">
            <ImageDown className="w-5 h-5 text-lilac-600" /> خروجی و چاپ
          </h2>
          <button className="btn btn-ghost !p-2" onClick={onClose} aria-label="بستن">
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="label">نام فایل</span>
            <input className="input" value={filename} onChange={(e) => setFilename(e.target.value)} />
          </label>

          <div className="space-y-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFmt(f.id)}
                className={`w-full flex items-center gap-3 rounded-2xl border p-3.5 text-start transition ${
                  fmt === f.id
                    ? 'border-lilac-500 bg-lilac-50 ring-2 ring-lilac-100'
                    : 'border-lilac-100 hover:border-lilac-300'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    fmt === f.id ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-700'
                  }`}
                >
                  <f.icon className="w-4.5 h-4.5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-black">{f.label}</span>
                  <span className="block text-[11px] text-ink/50 mt-0.5">{f.desc}</span>
                </span>
                <span
                  className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                    fmt === f.id ? 'border-lilac-600 bg-lilac-600 ring-2 ring-lilac-200' : 'border-lilac-300'
                  }`}
                />
              </button>
            ))}
          </div>

          {(fmt === 'png' || fmt === 'jpg') && (
            <div>
              <span className="label">کیفیت</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  [2, 'استاندارد ×۲'],
                  [3, 'بالا ×۳'],
                  [4, 'چاپ ×۴'],
                ].map(([v, l]) => (
                  <button
                    key={v as number}
                    className={`btn !py-2 text-xs ${mult === v ? 'btn-primary' : 'btn-soft'}`}
                    onClick={() => setMult(v as number)}
                  >
                    {l as string}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-ink/45 leading-5 bg-lilac-50 rounded-xl p-3">
            {fmt === 'pdf'
              ? `ابعاد PDF دقیقاً ${Math.round((page.width * 25.4) / 96)}×${Math.round((page.height * 25.4) / 96)} میلی‌متر خواهد بود و فونت‌های فارسی درون تصویر کیفیت چاپ حفظ می‌شوند.`
              : fmt === 'print'
                ? 'راهنماهای صفحه در خروجی چاپ نمی‌شوند.'
                : 'همهٔ خروجی‌ها شامل کل طراحی شما هستند.'}
          </p>

          <button className="btn btn-primary w-full py-3" onClick={() => void run()} disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> در حال تولید…
              </>
            ) : fmt === 'print' ? (
              <>
                <Printer className="w-4 h-4" /> باز کردن پنجرهٔ چاپ
              </>
            ) : (
              'دریافت خروجی'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
