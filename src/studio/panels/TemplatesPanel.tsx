/** پنل قالب‌ها — ۲۷ قالب واقعی با پیش‌نمایش رندرشده */
import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  TEMPLATES,
  TEMPLATE_CATEGORIES,
  previewTemplate,
  type TemplateCategory,
  type TemplateDef,
} from '../canvas/templates';
import { ensureAllFonts } from '../../lib/fonts';
import { useStudio } from '../StudioPage';

export default function TemplatesPanel() {
  const { canvas, applyTemplate } = useStudio();
  const [cat, setCat] = useState<TemplateCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const q = query.trim();
  const list = TEMPLATES.filter((t) => {
    const inCat = cat === 'all' || t.category === cat;
    const inQ =
      !q ||
      t.name.includes(q) ||
      t.tags.some((tag) => tag.includes(q)) ||
      t.id.includes(q);
    return inCat && inQ;
  });

  useEffect(() => {
    let alive = true;
    void ensureAllFonts().then(() => {
      if (!alive) return;
      const map: Record<string, string> = {};
      for (const t of TEMPLATES) {
        try {
          map[t.id] = previewTemplate(t, 240);
        } catch {
          /* پیش‌نمایش اختیاری است */
        }
      }
      if (alive) setPreviews(map);
    });
    return () => {
      alive = false;
    };
  }, []);

  const hasContent = (canvas?.getObjects().length ?? 0) > 0;

  const handlePick = (t: TemplateDef) => {
    if (hasContent) {
      setConfirmId(t.id);
    } else {
      applyTemplate(t);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="section-title !mb-0">کتابخانه قالب‌ها ({TEMPLATES.length})</p>
      </div>

      <div className="relative">
        <input
          className="input !py-2.5 ps-9 text-xs"
          placeholder="جستجو در قالب‌ها… مثلاً: ساعت، ریاضی، قاب"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <svg
          className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-ink/35"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          className={`text-xs font-bold rounded-full px-3 py-1.5 transition ${
            cat === 'all' ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-800 hover:bg-lilac-200'
          }`}
          onClick={() => setCat('all')}
        >
          همه
        </button>
        {TEMPLATE_CATEGORIES.map((c) => (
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

      {confirmId && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 animate-slide-up">
          <p className="text-xs font-bold text-amber-800 leading-6">
            طرح فعلی جایگزین می‌شود (قابل بازگردانی با Ctrl+Z). ادامه می‌دهید؟
          </p>
          <div className="flex gap-2 mt-2.5">
            <button
              className="btn btn-primary !py-2 flex-1"
              onClick={() => {
                const t = TEMPLATES.find((x) => x.id === confirmId);
                if (t) applyTemplate(t);
                setConfirmId(null);
              }}
            >
              <Check className="w-4 h-4" /> بله، جایگزین شود
            </button>
            <button className="btn btn-ghost !py-2" onClick={() => setConfirmId(null)}>
              <X className="w-4 h-4" /> انصراف
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {list.map((t) => (
          <button
            key={t.id}
            onClick={() => handlePick(t)}
            className="group card overflow-hidden text-start hover:border-lilac-400 hover:shadow-pop transition"
            title={t.name}
          >
            <div className="aspect-[3/4] bg-lilac-50 overflow-hidden border-b border-lilac-100">
              {previews[t.id] ? (
                <img
                  src={previews[t.id]}
                  alt={t.name}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition duration-300"
                  draggable={false}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-ink/35">
                  در حال رندر…
                </div>
              )}
            </div>
            <div className="p-2.5">
              <p className="text-[11px] font-black leading-tight group-hover:text-lilac-700 transition">{t.name}</p>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        هر قالب واقعاً وارد محیط ویرایش می‌شود؛ متن، رنگ، اندازه و چیدمان آن را می‌توانید تغییر دهید.
      </p>
    </div>
  );
}
