/** پنل ابزارهای هوشمند — پالت، چیدمان، پس‌زمینه، طرح از متن، قاب و حذف پس‌زمینه */
import { useState } from 'react';
import {
  Frame,
  LayoutGrid,
  MessageSquareQuote,
  Palette,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { fabric } from 'fabric';
import {
  BG_STYLES,
  FRAME_STYLES,
  LAYOUT_LABELS,
  applyGeneratedBackground,
  applyLayout,
  buildDraft,
  generateFrame,
  removeImageBackground,
  suggestPalettes,
  suggestTemplate,
  type BgStyle,
  type LayoutKind,
} from '../../lib/smart';
import { useStudio } from '../StudioPage';

export default function SmartPanel() {
  const {
    canvas,
    page,
    selection,
    updatePage,
    commit,
    refreshSelection,
    notify,
    applyTemplate,
    setTool,
  } = useStudio();

  const [draftText, setDraftText] = useState('');
  const [topicText, setTopicText] = useState('');
  const [bgBusy, setBgBusy] = useState(false);

  const palettes = suggestPalettes(page.background);

  const applyColorToSelection = (color: string) => {
    if (!canvas || !selection.length) {
      notify('اول یک عنصر را انتخاب کنید', 'err');
      return;
    }
    selection.forEach((o) => o.set('fill', color));
    canvas.requestRenderAll();
    commit();
    refreshSelection();
    notify('رنگ اعمال شد');
  };

  const doLayout = (kind: LayoutKind) => {
    if (!canvas) return;
    const n = applyLayout(canvas, kind);
    if (!n) {
      notify('حداقل دو عنصر لازم است', 'err');
      return;
    }
    commit();
    refreshSelection();
    notify(`${n} عنصر چیدمان شد`);
  };

  const doBackground = async (style: BgStyle) => {
    if (!canvas) return;
    setBgBusy(true);
    try {
      await applyGeneratedBackground(canvas, style);
      commit();
      notify('پس‌زمینهٔ تزئینی ساخته شد');
    } finally {
      setBgBusy(false);
    }
  };

  const doDraft = () => {
    if (!canvas) return;
    if (!draftText.trim()) {
      notify('اول توضیح طرح را بنویسید', 'err');
      return;
    }
    const objs = buildDraft(draftText, {
      pageWidth: canvas.getWidth(),
      pageHeight: canvas.getHeight(),
      pageBg: (canvas.backgroundColor as string) || '#FFFFFF',
    });
    if (!objs.length) {
      notify('متنی برای تبدیل پیدا نشد', 'err');
      return;
    }
    objs.forEach((o) => canvas.add(o));
    canvas.requestRenderAll();
    commit();
    refreshSelection();
    setDraftText('');
    notify(`طرح اولیه با ${objs.length} عنصر ساخته شد`);
  };

  const doSuggest = () => {
    if (!topicText.trim()) {
      notify('موضوع را بنویسید؛ مثلاً «برگه ریاضی»', 'err');
      return;
    }
    const t = suggestTemplate(topicText);
    if (!t) {
      notify('قالب مناسبی برای این موضوع پیدا نشد', 'err');
      return;
    }
    applyTemplate(t);
    setTopicText('');
  };

  const doFrame = (style: (typeof FRAME_STYLES)[number]['id']) => {
    if (!canvas) return;
    generateFrame(canvas, style);
    commit();
    refreshSelection();
    notify('قاب تولید شد');
  };

  const doRemoveBg = () => {
    const imgObj = selection.find((o) => (o.type ?? '').toLowerCase() === 'image');
    if (!canvas || !imgObj) {
      notify('اول یک تصویر را انتخاب کنید', 'err');
      return;
    }
    const img = imgObj as fabric.Image;
    const el = img.getElement();
    if (!el) return;
    try {
      const url = removeImageBackground(el as HTMLImageElement, 46);
      if (!url) {
        notify('پردازش تصویر ممکن نشد', 'err');
        return;
      }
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
        commit();
        refreshSelection();
        notify('پس‌زمینهٔ تصویر حذف شد');
      });
    } catch {
      notify('خطا در پردازش تصویر', 'err');
    }
  };

  const hasImage = selection.some((o) => (o.type ?? '').toLowerCase() === 'image');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-lilac-600" />
        <p className="section-title !mb-0">ابزارهای هوشمند</p>
      </div>

      {/* پالت رنگ */}
      <div>
        <p className="flex items-center gap-1.5 section-title">
          <Palette className="w-3.5 h-3.5" /> پیشنهاد ترکیب رنگ
        </p>
        <div className="space-y-2 max-h-44 overflow-y-auto scroll-thin pe-1">
          {palettes.map((p) => (
            <div key={p.id} className="rounded-xl bg-lilac-50 p-2.5">
              <p className="text-[10px] font-black text-ink/55 mb-1.5">{p.name}</p>
              <div className="flex gap-1.5">
                {p.colors.map((c, i) => (
                  <button
                    key={`${c}-${i}`}
                    onClick={() => applyColorToSelection(c)}
                    className="flex-1 h-7 rounded-md border border-white shadow-sm hover:scale-105 transition"
                    style={{ background: c }}
                    title={`اعمال ${c}`}
                  />
                ))}
                <button
                  onClick={() => {
                    updatePage({ background: p.colors[0] });
                    notify('پس‌زمینه صفحه عوض شد');
                  }}
                  className="text-[9px] font-bold bg-white rounded-md px-2 border border-lilac-200 text-lilac-700 hover:bg-lilac-100"
                >
                  صفحه
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-ink/40 mt-1.5">روی هر رنگ کلیک کنید → روی عنصر انتخابی اعمال می‌شود.</p>
      </div>

      {/* چیدمان */}
      <div>
        <p className="flex items-center gap-1.5 section-title">
          <LayoutGrid className="w-3.5 h-3.5" /> پیشنهاد چیدمان
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(LAYOUT_LABELS) as LayoutKind[]).map((k) => (
            <button key={k} className="card p-2.5 text-[11px] font-bold hover:border-lilac-300 hover:shadow-pop transition" onClick={() => doLayout(k)}>
              {LAYOUT_LABELS[k]}
            </button>
          ))}
        </div>
      </div>

      {/* پس‌زمینه تزئینی */}
      <div>
        <p className="flex items-center gap-1.5 section-title">
          <Wand2 className="w-3.5 h-3.5" /> ساخت پس‌زمینهٔ تزئینی
        </p>
        <div className="flex flex-wrap gap-1.5">
          {BG_STYLES.map((s) => (
            <button
              key={s.id}
              disabled={bgBusy}
              onClick={() => void doBackground(s.id)}
              className="text-[11px] font-bold rounded-full px-3 py-1.5 bg-lilac-100 text-lilac-800 hover:bg-lilac-200 transition disabled:opacity-50"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* طرح از متن */}
      <div>
        <p className="flex items-center gap-1.5 section-title">
          <MessageSquareQuote className="w-3.5 h-3.5" /> تبدیل توضیح متنی به طرح
        </p>
        <textarea
          className="input min-h-[92px] text-xs leading-6 resize-y"
          placeholder={'تیتر: هفتهٔ کتاب\nمتن: کتابخانهٔ مدرسه باز است…\nلیست:\n- مطالعه روزانه\n- معرفی کتاب برتر'}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
        />
        <button className="btn btn-primary w-full mt-2 !py-2 text-xs" onClick={doDraft}>
          ساخت طرح اولیه
        </button>
      </div>

      {/* پیشنهاد قالب */}
      <div>
        <p className="flex items-center gap-1.5 section-title">
          <Frame className="w-3.5 h-3.5" /> پیشنهاد قالب با موضوع
        </p>
        <div className="flex gap-2">
          <input
            className="input !py-2 text-xs"
            placeholder="مثلاً: برگهٔ ریاضی پایه سوم"
            value={topicText}
            onChange={(e) => setTopicText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && doSuggest()}
          />
          <button className="btn btn-soft !py-2 text-xs shrink-0" onClick={doSuggest}>
            پیشنهاد
          </button>
        </div>
      </div>

      {/* قاب خودکار */}
      <div>
        <p className="flex items-center gap-1.5 section-title">✨ تولید قاب با ترکیب رنگ خودکار</p>
        <div className="flex flex-wrap gap-1.5">
          {FRAME_STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => doFrame(s.id)}
              className="text-[11px] font-bold rounded-full px-3 py-1.5 bg-ink text-white hover:bg-lilac-800 transition"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* حذف پس‌زمینه تصویر */}
      <div className="rounded-2xl border border-dashed border-lilac-300 p-3.5 bg-lilac-50/60">
        <p className="text-xs font-black flex items-center gap-1.5 mb-1">
          <Trash2 className="w-3.5 h-3.5 text-lilac-600" /> حذف پس‌زمینهٔ تصویر
        </p>
        <p className="text-[10px] text-ink/50 leading-5 mb-2">
          {hasImage
            ? 'تصویر انتخاب شده؛ پس‌زمینهٔ یکدست آن به‌صورت خودکار شفاف می‌شود.'
            : 'یک تصویر را از کتابخانه یا آپلود به صفحه اضافه و انتخاب کنید.'}
        </p>
        <button className="btn btn-soft w-full !py-2 text-xs" onClick={doRemoveBg} disabled={!hasImage}>
          حذف پس‌زمینهٔ تصویر انتخابی
        </button>
      </div>

      <button className="btn btn-ghost w-full text-xs" onClick={() => setTool('select')}>
        بازگشت به ابزار انتخاب
      </button>
    </div>
  );
}
