/** پنل متن — افزودن و استایل‌های آماده */
import { Bold, Heading1, Italic, Pilcrow, Plus, Sparkles, Type } from 'lucide-react';
import { fabric } from 'fabric';
import { FONTS, ensureFont } from '../../lib/fonts';
import { useStudio } from '../StudioPage';

const PRESETS: Array<{
  id: string;
  label: string;
  icon: typeof Heading1;
  style: Partial<fabric.ITextOptions>;
}> = [
  {
    id: 'title',
    label: 'تیتر بزرگ',
    icon: Heading1,
    style: { fontSize: 64, fontFamily: 'Lalezar', fill: '#432A6B', fontWeight: 'normal' },
  },
  {
    id: 'subtitle',
    label: 'زیرعنوان',
    icon: Sparkles,
    style: { fontSize: 34, fontFamily: 'Vazirmatn', fill: '#7C4EC2', fontWeight: 'bold' },
  },
  {
    id: 'body',
    label: 'متن معمولی',
    icon: Pilcrow,
    style: { fontSize: 24, fontFamily: 'Vazirmatn', fill: '#14121A', fontWeight: 'normal' },
  },
  {
    id: 'nastaliq',
    label: 'متن نستعلیق',
    icon: Type,
    style: { fontSize: 44, fontFamily: 'Noto Nastaliq Urdu', fill: '#1B4332', fontWeight: 'normal' },
  },
];

export default function TextPanel() {
  const { canvas, selection, setTool, commit, refreshSelection, notify } = useStudio();

  const activeText = selection.find((o) => {
    const t = (o.type ?? '').toLowerCase();
    return t === 'i-text' || t === 'textbox' || t === 'text';
  });

  const addText = () => {
    setTool('text');
    notify('روی صفحه کلیک کنید تا متن اضافه شود');
  };

  const addWithStyle = async (style: Partial<fabric.ITextOptions>, label: string) => {
    if (!canvas) return;
    if (activeText) {
      activeText.set(style as Record<string, unknown>);
      activeText.setCoords();
      canvas.requestRenderAll();
      commit();
      refreshSelection();
      notify(`استایل «${label}» اعمال شد`);
      return;
    }
    const itext = new fabric.IText(label === 'تیتر بزرگ' ? 'تیتر خود را بنویسید' : 'متن خود را بنویسید', {
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2 - 40,
      originX: 'center',
      textAlign: 'center',
      direction: 'rtl',
      name: 'text',
      borderColor: '#9B6FD8',
      cornerColor: '#7C4EC2',
      cornerStyle: 'circle',
      ...style,
    } as fabric.ITextOptions);
    await ensureFont(String(style.fontFamily ?? 'Vazirmatn'));
    canvas.add(itext);
    canvas.setActiveObject(itext);
    canvas.requestRenderAll();
    setTool('select');
    commit();
    refreshSelection();
  };

  const toggleStyle = (key: 'fontWeight' | 'fontStyle', on: string, off: string) => {
    if (!activeText || !canvas) return;
    const t = activeText as fabric.IText;
    const cur = (t[key] as string) ?? 'normal';
    t.set(key, (cur === on ? off : on) as 'bold' | 'normal' | 'italic');
    canvas.requestRenderAll();
    commit();
    refreshSelection();
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <p className="section-title">متن</p>

      <button onClick={addText} className="btn btn-primary w-full py-3">
        <Plus className="w-4 h-4" /> افزودن متن (کلیک روی صفحه)
      </button>

      <div>
        <p className="section-title">استایل‌های آماده</p>
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => void addWithStyle(p.style, p.label)}
              className="card p-3 text-start hover:border-lilac-300 hover:shadow-pop transition group"
            >
              <p.icon className="w-4 h-4 text-lilac-500 mb-1.5" />
              <p className="text-xs font-bold group-hover:text-lilac-700">{p.label}</p>
            </button>
          ))}
        </div>
      </div>

      {activeText && (
        <div className="card p-3.5 space-y-3">
          <p className="section-title !mb-1">سبک متن انتخابی</p>
          <div className="flex gap-1.5">
            <button
              className={`btn flex-1 ${(activeText as fabric.IText).fontWeight === 'bold' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => toggleStyle('fontWeight', 'bold', 'normal')}
              title="ضخیم"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              className={`btn flex-1 ${(activeText as fabric.IText).fontStyle === 'italic' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => toggleStyle('fontStyle', 'italic', 'normal')}
              title="مورب"
            >
              <Italic className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div>
        <p className="section-title">فونت‌ها</p>
        <div className="space-y-1.5">
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => void addWithStyle({ fontFamily: f.id }, f.label)}
              className="w-full rounded-xl px-3.5 py-2.5 text-start bg-lilac-50 hover:bg-lilac-100 transition flex items-center justify-between gap-2"
              style={{ fontFamily: f.css }}
            >
              <span className="text-sm font-semibold" style={{ fontFamily: f.css }}>
                {f.label}
              </span>
              <span className="text-xs text-ink/40">جهانگیری ۱۲۳</span>
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        برای ویرایش متن موجود، <b>دو بار</b> روی آن کلیک کنید. فونت نستعلیق برای عناوین زیبای فارسی مناسب است.
      </p>
    </div>
  );
}
