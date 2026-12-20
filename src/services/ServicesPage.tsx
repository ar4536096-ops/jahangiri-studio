/**
 * JAHANGIRI STUDIO — صفحهٔ خدمات
 * ماشین‌حساب دقیق (رندینگ ۱۲ رقمی بدون خطای اعشار) + یادداشت واقعی با ذخیرهٔ دائمی
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Calculator as CalcIcon, ChevronLeft, Copy, Globe, MapPin, Plus, Search, StickyNote, Trash2, X as XIcon } from 'lucide-react';
import { LINKS, CATEGORIES, LINK_COUNT, type LinkDef } from './links';
import { AREA_CODES, AREA_COUNT, PROVINCES } from './areaCodes';

/* ───────── ابزار اعداد فارسی ───────── */
const toFa = (s: string) => s.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const fmtDisplay = (raw: string): string => {
  if (raw === 'ERR') return 'خطا';
  const neg = raw.startsWith('-');
  const body = neg ? raw.slice(1) : raw;
  const [intPart, dec] = body.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  let out = toFa(grouped);
  if (dec !== undefined) out += '٫' + toFa(dec);
  return (neg ? '−' : '') + out;
};

/** رندینگ هوشمند: کشتن نویز اعشار بدون آسیب به دقت */
const smooth = (x: number): number => {
  if (!isFinite(x)) return x;
  if (Math.abs(x) >= 1e15) return x;
  const r = Math.round(x * 1e12) / 1e12;
  return Object.is(r, -0) ? 0 : r;
};

const compute = (a: number, op: string, b: number): number | 'ERR' => {
  switch (op) {
    case '+':
      return smooth(a + b);
    case '−':
      return smooth(a - b);
    case '×':
      return smooth(a * b);
    case '÷':
      if (b === 0) return 'ERR';
      return smooth(a / b);
    default:
      return b;
  }
};

const rawToNum = (s: string): number => {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

/* ───────── ماشین‌حساب ───────── */
function Calculator() {
  const [disp, setDisp] = useState('0'); // رشتهٔ لاتین خام
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [expr, setExpr] = useState('');

  const reset = useCallback(() => {
    setDisp('0');
    setAcc(null);
    setOp(null);
    setFresh(true);
    setExpr('');
  }, []);

  const digit = useCallback(
    (d: string) => {
      setDisp((cur) => {
        if (cur === 'ERR') {
          setFresh(true);
          return d === '.' ? '0.' : d;
        }
        if (fresh) {
          setFresh(false);
          return d === '.' ? '0.' : d;
        }
        if (d === '.' && cur.includes('.')) return cur;
        if (cur.replace(/[-.]/g, '').length >= 15) return cur;
        if (cur === '0' && d !== '.') return d;
        return cur + d;
      });
    },
    [fresh],
  );

  const setOperator = useCallback(
    (o: string) => {
      setDisp((cur) => {
        if (cur === 'ERR') return cur;
        const b = rawToNum(cur);
        if (acc !== null && op && !fresh) {
          const r = compute(acc, op, b);
          if (r === 'ERR') {
            setExpr('خطا');
            setAcc(null);
            setOp(null);
            setFresh(true);
            return 'ERR';
          }
          setAcc(r);
          setExpr(`${fmtDisplay(String(r))} ${o}`);
          setFresh(true);
          return String(r);
        }
        setAcc(b);
        setExpr(`${fmtDisplay(cur)} ${o}`);
        setFresh(true);
        return cur;
      });
      setOp(o);
    },
    [acc, op, fresh],
  );

  const equals = useCallback(() => {
    setDisp((cur) => {
      if (cur === 'ERR' || acc === null || !op) return cur;
      const b = rawToNum(cur);
      const r = compute(acc, op, b);
      setExpr(`${fmtDisplay(String(acc))} ${op} ${fmtDisplay(cur)} =`);
      setAcc(null);
      setOp(null);
      setFresh(true);
      return r === 'ERR' ? 'ERR' : String(r);
    });
  }, [acc, op]);

  const percent = useCallback(() => {
    setDisp((cur) => {
      if (cur === 'ERR') return cur;
      const v = smooth(rawToNum(cur) / 100);
      return String(v);
    });
    setFresh(true);
  }, []);

  const toggleSign = useCallback(() => {
    setDisp((cur) => {
      if (cur === 'ERR') return cur;
      if (cur === '0') return cur;
      return cur.startsWith('-') ? cur.slice(1) : '-' + cur;
    });
  }, []);

  const backspace = useCallback(() => {
    setDisp((cur) => {
      if (cur === 'ERR') return '0';
      const next = cur.length > 1 ? cur.slice(0, -1) : '0';
      return next === '-' ? '0' : next;
    });
    setFresh(false);
  }, []);

  /* کیبورد (نسخهٔ کامپیوتر) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (/^[0-9]$/.test(k)) {
        e.preventDefault();
        digit(k);
      } else if (k === '.') {
        e.preventDefault();
        digit('.');
      } else if (k === '+') {
        e.preventDefault();
        setOperator('+');
      } else if (k === '-') {
        e.preventDefault();
        setOperator('−');
      } else if (k === '*' || k === 'x') {
        e.preventDefault();
        setOperator('×');
      } else if (k === '/') {
        e.preventDefault();
        setOperator('÷');
      } else if (k === 'Enter' || k === '=') {
        e.preventDefault();
        equals();
      } else if (k === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (k === 'Escape' || k === 'Delete') {
        e.preventDefault();
        reset();
      } else if (k === '%') {
        e.preventDefault();
        percent();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [digit, setOperator, equals, backspace, reset, percent]);

  const Key = ({
    label,
    onClick,
    variant = 'digit',
    aria,
  }: {
    label: React.ReactNode;
    onClick: () => void;
    variant?: 'digit' | 'op' | 'acc' | 'equals' | 'muted';
    aria?: string;
  }) => {
    const base =
      'h-14 sm:h-16 rounded-2xl font-black text-lg sm:text-xl transition-all active:scale-95 select-none flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70';
    const styles: Record<string, string> = {
      digit: 'bg-white/[0.10] hover:bg-white/[0.18] text-white border border-white/10',
      op: 'bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-200 border border-cyan-300/30',
      acc: 'bg-white/[0.06] hover:bg-white/[0.14] text-white/80 border border-white/10',
      equals: 'bg-gradient-to-br from-cyan-300 to-sky-500 text-slate-900 shadow-[0_10px_26px_-12px_rgba(34,211,238,0.8)] hover:brightness-110',
      muted: 'bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30',
    };
    return (
      <button type="button" onClick={onClick} className={`${base} ${styles[variant]}`} title={aria} aria-label={aria}>
        {label}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* نمایشگر */}
      <div className="rounded-3xl bg-black/55 border border-white/12 backdrop-blur px-5 py-5 shadow-[inset_0_2px_18px_rgba(0,0,0,0.6)]">
        <div data-calc-expr className="h-6 text-left text-sm text-cyan-200/70 font-bold overflow-hidden" dir="ltr">
          {expr}
        </div>
        <div
          data-calc-display
          className="mt-1 text-left text-4xl sm:text-5xl font-black tracking-wide overflow-x-auto whitespace-nowrap"
          dir="ltr"
        >
          {fmtDisplay(disp)}
        </div>
      </div>

      {/* کلیدها */}
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        <Key label="C" onClick={reset} variant="muted" aria="پاک‌سازی" />
        <Key label="⌫" onClick={backspace} variant="acc" aria="حذف رقم" />
        <Key label="٪" onClick={percent} variant="op" aria="درصد" />
        <Key label="÷" onClick={() => setOperator('÷')} variant="op" aria="تقسیم" />

        <Key label={toFa('7')} onClick={() => digit('7')} aria="۷" />
        <Key label={toFa('8')} onClick={() => digit('8')} aria="۸" />
        <Key label={toFa('9')} onClick={() => digit('9')} aria="۹" />
        <Key label="×" onClick={() => setOperator('×')} variant="op" aria="ضرب" />

        <Key label={toFa('4')} onClick={() => digit('4')} aria="۴" />
        <Key label={toFa('5')} onClick={() => digit('5')} aria="۵" />
        <Key label={toFa('6')} onClick={() => digit('6')} aria="۶" />
        <Key label="−" onClick={() => setOperator('−')} variant="op" aria="منها" />

        <Key label={toFa('1')} onClick={() => digit('1')} aria="۱" />
        <Key label={toFa('2')} onClick={() => digit('2')} aria="۲" />
        <Key label={toFa('3')} onClick={() => digit('3')} aria="۳" />
        <Key label="+" onClick={() => setOperator('+')} variant="op" aria="جمع" />

        <Key label="±" onClick={toggleSign} variant="acc" aria="تغییر علامت" />
        <Key label={toFa('0')} onClick={() => digit('0')} aria="۰" />
        <Key label="٫" onClick={() => digit('.')} variant="acc" aria="ممیز" />
        <Key label="=" onClick={equals} variant="equals" aria="برابر" />
      </div>

      <p className="text-[11px] text-white/40 text-center leading-6">
        محاسبات با دقت ۱۲ رقم اعشار — بدون خطای شناور (۰٫۱ + ۰٫۲ = ۰٫۳) • در کامپیوتر می‌توانید از کیبورد هم استفاده کنید
      </p>
    </div>
  );
}

/* ───────── یادداشت‌ها ───────── */
interface Note {
  id: string;
  text: string;
  ts: number;
}

const NOTES_KEY = 'jahan.services.notes';

const loadNotes = (): Note[] => {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Note[];
    if (Array.isArray(arr)) return arr.filter((n) => n && n.id && typeof n.text === 'string');
  } catch {
    /* مهم نیست */
  }
  return [];
};

const saveNotes = (list: Note[]) => {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(list));
  } catch {
    /* حجم زیاد */
  }
};

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleString('fa-IR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function NotesApp() {
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const [openId, setOpenId] = useState<string | null>(null); // null = لیست
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const openNew = () => {
    setDraft('');
    setOpenId('new');
    setConfirmDel(null);
    window.setTimeout(() => taRef.current?.focus(), 50);
  };

  const openNote = (n: Note) => {
    setDraft(n.text);
    setOpenId(n.id);
    setConfirmDel(null);
  };

  const back = () => {
    const text = draft.trim();
    if (openId === 'new') {
      if (text) {
        const n: Note = { id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text, ts: Date.now() };
        setNotes((prev) => {
          const next = [n, ...prev];
          saveNotes(next);
          return next;
        });
      }
    } else if (openId) {
      setNotes((prev) => {
        const next = prev.map((n) => (n.id === openId ? { ...n, text, ts: Date.now() } : n));
        saveNotes(next);
        return next;
      });
    }
    setOpenId(null);
  };

  const removeNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveNotes(next);
      return next;
    });
    setConfirmDel(null);
    if (openId === id) setOpenId(null);
  };

  const filtered = useMemo(() => {
    const q = query.trim();
    const sorted = [...notes].sort((a, b) => b.ts - a.ts);
    if (!q) return sorted;
    return sorted.filter((n) => n.text.includes(q));
  }, [notes, query]);

  /* ── حالت ویرایش ── */
  if (openId) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-2 pb-3">
          <button
            onClick={back}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 grid place-items-center active:scale-95 transition-all"
            title="بازگشت و ذخیره"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="font-black text-sm sm:text-base">{openId === 'new' ? 'یادداشت جدید' : 'ویرایش یادداشت'}</div>
          <div className="flex-1" />
          {openId !== 'new' && (
            <button
              onClick={() => setConfirmDel(openId)}
              className="w-10 h-10 rounded-2xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-200 grid place-items-center active:scale-95 transition-all"
              title="حذف یادداشت"
            >
              <Trash2 className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
            </button>
          )}
        </div>

        {confirmDel === openId && (
          <div className="mb-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 p-3 flex items-center gap-2 text-sm">
            <span className="flex-1 text-rose-100">یادداشت حذف شود؟</span>
            <button onClick={() => removeNote(openId)} className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 font-black text-white">
              بله
            </button>
            <button onClick={() => setConfirmDel(null)} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25">
              خیر
            </button>
          </div>
        )}

        <textarea
          ref={taRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="بنویسید… (متن خودکار ذخیره می‌شود)"
          className="flex-1 min-h-[50vh] w-full rounded-3xl bg-white/[0.07] border border-white/12 px-4 py-4 text-[15px] leading-8 text-white placeholder-white/35 outline-none focus:border-cyan-300/50 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.12)] transition-all resize-none"
        />
        <div className="flex items-center justify-between pt-2 text-[11px] text-white/45">
          <span>{toFa(String(draft.length))} نویسه</span>
          <span>ذخیرهٔ خودکار هنگام بازگشت ✓</span>
        </div>
      </div>
    );
  }

  /* ── لیست ── */
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-2 pb-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در یادداشت‌ها…"
            className="w-full rounded-2xl bg-white/[0.08] border border-white/12 pr-9 pl-4 py-3 text-sm outline-none focus:border-cyan-300/50 transition-colors placeholder:text-white/35"
          />
        </div>
        <button
          onClick={openNew}
          className="shrink-0 flex items-center gap-1.5 rounded-2xl bg-gradient-to-br from-cyan-300 to-sky-500 text-slate-900 font-black text-sm px-4 py-3 active:scale-95 transition-all shadow-[0_10px_26px_-14px_rgba(34,211,238,0.9)]"
          title="یادداشت جدید"
        >
          <Plus className="w-4 h-4" /> جدید
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="flex-1 grid place-items-center">
          <div className="text-center bg-white/[0.05] border border-cyan-400/25 rounded-3xl px-8 py-8 max-w-sm shadow-[0_0_40px_-18px_rgba(34,211,238,0.4)]">
            <div className="text-4xl mb-2">📝</div>
            <p className="font-black">{query ? 'یادداشتی پیدا نشد' : 'هنوز یادداشتی ندارید'}</p>
            <p className="text-sm text-white/55 mt-1.5 leading-6">
              {query ? 'عبارت دیگری را امتحان کنید.' : 'روی «جدید» بزنید و اولین یادداشتتان را بنویسید.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pb-2 -mx-1 px-1">
          {filtered.map((n) => {
            const lines = n.text.split('\n');
            return (
              <button
                key={n.id}
                onClick={() => openNote(n)}
                className="w-full text-right rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 px-4 py-3.5 transition-colors active:scale-[0.99] group"
              >
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm truncate flex-1">{lines[0].slice(0, 40) || 'بدون عنوان'}</span>
                  <span className="text-[10px] text-white/40 shrink-0">{fmtDate(n.ts)}</span>
                </div>
                {lines.length > 1 && (
                  <div className="text-xs text-white/50 mt-1 line-clamp-2 leading-6">{lines.slice(1).join(' ').slice(0, 90)}</div>
                )}
                <div className="text-[10px] text-cyan-200/50 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">برای ویرایش بزنید</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ───────── لینک‌های اداری با سرچ ───────── */
function LinksTab() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const query = q.trim().toLowerCase();
  const filtered = LINKS.filter((l) => {
    if (cat && l.c !== cat) return false;
    if (!query) return true;
    return l.n.toLowerCase().includes(query) || l.d.includes(q.trim()) || l.u.toLowerCase().includes(query);
  });

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* سرچ */}
      <div className="relative mb-3">
        <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-cyan-300/70 pointer-events-none" style={{ width: 18, height: 18 }} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`سرچ در ${toFa(String(LINK_COUNT))} لینک اداری… (نام، توضیح یا دامنه)`}
          data-links-search
          className="w-full rounded-2xl bg-white/[0.08] border border-cyan-400/25 pr-11 pl-10 py-3.5 text-sm outline-none focus:border-cyan-300/60 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.14)] transition-all placeholder:text-white/35"
        />
        {q && (
          <button onClick={() => setQ('')} className="absolute left-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 grid place-items-center" title="پاک کردن جستجو">
            <XIcon className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* دسته‌ها */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1 mb-2" style={{ scrollbarWidth: 'thin' }}>
        <button
          onClick={() => setCat(null)}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black border transition-all ${
            cat === null ? 'bg-cyan-400/25 border-cyan-300/60 text-cyan-100' : 'bg-white/[0.07] border-white/12 text-white/60 hover:text-white'
          }`}
        >
          همه
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => setCat(cat === c.key ? null : c.key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-black border transition-all ${
              cat === c.key ? 'bg-cyan-400/25 border-cyan-300/60 text-cyan-100' : 'bg-white/[0.07] border-white/12 text-white/60 hover:text-white'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="text-[11px] text-white/45 pb-2">
        {toFa(String(filtered.length))} نتیجه {query || cat ? 'از ' + toFa(String(LINK_COUNT)) : '• همه با لینک مستقیم و توضیح'}
      </div>

      {/* فهرست */}
      {filtered.length === 0 ? (
        <div className="flex-1 grid place-items-center">
          <div className="text-center bg-white/[0.05] border border-cyan-400/25 rounded-3xl px-8 py-8 max-w-sm">
            <div className="text-4xl mb-2">🔍</div>
            <p className="font-black">چیزی پیدا نشد</p>
            <p className="text-sm text-white/55 mt-1.5">عبارت دیگری را امتحان کنید.</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pb-2 -mx-1 px-1">
          {filtered.map((l, i) => (
            <a
              key={l.u + i}
              href={l.u}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-2xl bg-white/[0.07] hover:bg-cyan-400/[0.10] hover:border-cyan-300/40 border border-white/10 px-4 py-3.5 transition-all group"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-sm">{l.n}</span>
                {l.l === 1 && (
                  <span className="text-[10px] font-black rounded-full bg-cyan-400/20 border border-cyan-300/50 text-cyan-100 px-2 py-0.5">ورود مستقیم</span>
                )}
                <span className="flex-1" />
                <span className="text-[10px] text-white/40 group-hover:text-cyan-200/70 transition-colors" dir="ltr">
                  {l.u.replace(/^https?:\/\//, '').split('/')[0]}
                </span>
              </div>
              <div className="text-xs text-white/55 mt-1 leading-6">{l.d}</div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────── کد منطقه — کد شهرهای ایران ───────── */
function AreaTab() {
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const query = q.trim().toLowerCase();
  const filtered = AREA_CODES.filter((r) => !query || r.city.toLowerCase().includes(query) || r.prov.includes(q.trim()) || r.code.includes(query));

  const copy = (code: string, id: string) => {
    try {
      void navigator.clipboard.writeText(code);
      setCopied(id);
      window.setTimeout(() => setCopied(null), 1400);
    } catch {
      /* بدون کلیپ‌بورد */
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="relative mb-3">
        <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-cyan-300/70 pointer-events-none" style={{ width: 18, height: 18 }} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="سرچ شهر یا استان… (مثلاً تبریز، یزد، چابهار)"
          data-area-search
          className="w-full rounded-2xl bg-white/[0.08] border border-cyan-400/25 pr-11 pl-4 py-3.5 text-sm outline-none focus:border-cyan-300/60 focus:shadow-[0_0_0_3px_rgba(34,211,238,0.14)] transition-all placeholder:text-white/35"
        />
      </div>

      {/* کدهای استان (۳۱ استان) */}
      {!q && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 mb-3">
          {PROVINCES.map((pv) => {
            const pc = AREA_CODES.find((r) => r.prov === pv)?.pcode ?? '';
            return (
              <button
                key={pv}
                onClick={() => copy(pc, 'p' + pv)}
                className="rounded-xl bg-white/[0.06] border border-white/10 px-2 py-2 text-right hover:border-cyan-300/40 transition-all active:scale-95"
                title={`کپی کد ${pv}`}
              >
                <div className="text-[10px] text-white/55 truncate">{pv}</div>
                <div className="text-sm font-black text-cyan-200" dir="ltr">
                  {toFa(pc)}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="text-[11px] text-white/45 pb-2">{toFa(String(q ? filtered.length : AREA_COUNT))} شهر در {toFa('31')} استان — برای تماس: کد شهر + شماره</div>

      {filtered.length === 0 ? (
        <div className="flex-1 grid place-items-center">
          <div className="text-center bg-white/[0.05] border border-cyan-400/25 rounded-3xl px-8 py-8 max-w-sm">
            <div className="text-4xl mb-2">📍</div>
            <p className="font-black">شهری پیدا نشد</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pb-2 -mx-1 px-1">
          {filtered.map((r, i) => {
            const id = r.prov + r.city + i;
            return (
              <div key={id} className="flex items-center gap-3 rounded-xl bg-white/[0.06] border border-white/10 px-4 py-2.5 hover:border-cyan-300/30 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="font-black text-sm">{r.city}</div>
                  <div className="text-[10px] text-white/45">{r.prov}</div>
                </div>
                <button
                  onClick={() => copy(r.code, id)}
                  className="flex items-center gap-2 rounded-xl bg-cyan-400/12 border border-cyan-300/40 px-3 py-2 hover:bg-cyan-400/25 transition-all active:scale-95"
                  title={`کپی کد ${r.city}`}
                >
                  <span className="font-mono font-black text-cyan-100 text-sm" dir="ltr">
                    {toFa(r.code)}
                  </span>
                  {copied === id ? (
                    <span className="text-[10px] text-green-300 font-black">کپی ✓</span>
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-cyan-200/80" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-[10px] text-white/40 pt-2 leading-5">
        نکته: در استان‌های همکد (تهران ۰۲۱، مازندران ۰۱۱ و…) کد استان جلوی همهٔ شهرها گرفته می‌شود؛ برای شهرهای دیگر کد شهر بالا را بگیرید.
      </p>
    </div>
  );
}

/* ───────── صفحهٔ خدمات ───────── */
export default function ServicesPage({ onMenu }: { onMenu: () => void }) {
  const [tab, setTab] = useState<'calc' | 'notes' | 'links' | 'area'>('calc');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen text-white" style={{ background: '#08080a' }}>
      {/* هدر */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/70 backdrop-blur-xl">
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent" />
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={onMenu}
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 grid place-items-center active:scale-95 transition-all"
            title="بازگشت به منو"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-9 h-9 rounded-2xl bg-cyan-400/15 ring-1 ring-cyan-300/40 grid place-items-center text-cyan-200 shrink-0">
            <CalcIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-black text-base leading-tight bg-gradient-to-l from-cyan-200 to-white bg-clip-text text-transparent">
              خدمات جهانگیری
            </div>
            <div className="text-[10px] text-white/45">{`ماشین‌حساب، یادداشت، ${toFa(String(LINK_COUNT))} لینک اداری و کد منطقهٔ شهرها`}</div>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-5">
        {/* تب‌های segmented اپلی */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-3xl bg-white/[0.07] border border-white/12 p-1.5 mb-5">
          {(
            [
              { k: 'calc', label: 'ماشین‌حساب', icon: <CalcIcon className="w-4 h-4" /> },
              { k: 'notes', label: 'یادداشت', icon: <StickyNote className="w-4 h-4" /> },
              { k: 'links', label: 'لینک‌ها', icon: <Globe className="w-4 h-4" /> },
              { k: 'area', label: 'کد منطقه', icon: <MapPin className="w-4 h-4" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k)}
              className={`flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs sm:text-sm font-black transition-all active:scale-95 ${
                tab === t.k
                  ? 'bg-gradient-to-br from-cyan-300/90 to-sky-500/90 text-slate-900 shadow-[0_10px_26px_-14px_rgba(34,211,238,0.9)]'
                  : 'text-white/60 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="min-h-[60vh]">
          {tab === 'calc' && <Calculator />}
          {tab === 'notes' && <NotesApp />}
          {tab === 'links' && <LinksTab />}
          {tab === 'area' && <AreaTab />}
        </div>
      </div>
    </div>
  );
}
