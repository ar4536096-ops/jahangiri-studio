import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCheck,
  Image as ImageIcon,
  Paperclip,
  Pencil,
  Send as SendIcon,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import type { MessengerBus } from './bus';
import { stickerById, STICKERS } from './stickers';
import { newId, type Msg, type Profile, type Settings } from './types';

const REACTIONS = ['❤️', '🔥', '👍', '👎'];
const CACHE_PREFIX = 'jahan.msg.cache.';

const faNum = (n: number) => n.toLocaleString('fa-IR');
const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
const fmtDay = (ts: number) => {
  const d = new Date(ts);
  const today = new Date();
  const yest = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return 'امروز';
  if (d.toDateString() === yest.toDateString()) return 'دیروز';
  return d.toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' });
};

async function compressImage(file: File): Promise<string> {
  const dataUrl: string = await new Promise((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => res(String(rd.result));
    rd.onerror = () => rej(new Error('read'));
    rd.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('decode'));
    i.src = dataUrl;
  });
  const draw = (max: number, q: number): string => {
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * s));
    cv.height = Math.max(1, Math.round(img.height * s));
    const ctx = cv.getContext('2d')!;
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', q);
  };
  let out = draw(1152, 0.72);
  if (out.length > 600_000) out = draw(864, 0.58);
  if (out.length > 840_000) throw new Error('too-big');
  return out;
}

interface Props {
  room: string;
  profile: Profile;
  settings: Settings;
  bus: MessengerBus;
  clearSignal: number;
}

export default function ChatView({ room, profile, settings, bus, clearSignal }: Props) {
  const [msgs, setMsgs] = useState<Record<string, Msg>>({});
  const [draft, setDraft] = useState('');
  const [panel, setPanel] = useState<'none' | 'stickers' | 'attach'>('none');
  const [pollOpen, setPollOpen] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [typing, setTyping] = useState<Record<string, { name: string; until: number }>>({});
  const [cursors, setCursors] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const [unread, setUnread] = useState(0);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef(0);
  const lastPingT = useRef(0);
  const lastReadPub = useRef(0);
  const stickBottom = useRef(true);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;
  const savedRoom = useRef('');

  const showToast = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  /* ── بارگذاری تاریخچهٔ محلی ── */
  useEffect(() => {
    savedRoom.current = room;
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + room);
      if (raw && settingsRef.current.saveLocal) {
        const arr = JSON.parse(raw) as Msg[];
        if (Array.isArray(arr)) {
          setMsgs(Object.fromEntries(arr.map((m) => [m.id, m])));
        }
      }
    } catch {
      /* مهم نیست */
    }
    return () => {
      if (savedRoom.current !== room) {
        /* تعویض اتاق */
      }
    };
  }, [room]);

  /* ── ذخیرهٔ محلی (debounce) ── */
  useEffect(() => {
    if (!settings.saveLocal) return;
    const t = window.setTimeout(() => {
      try {
        const arr = Object.values(msgs).sort((a, b) => a.ts - b.ts);
        localStorage.setItem(CACHE_PREFIX + room, JSON.stringify(arr));
      } catch {
        /* حجم زیاد — بی‌صدا رد می‌شویم */
      }
    }, 800);
    return () => window.clearTimeout(t);
  }, [msgs, room, settings.saveLocal]);

  /* ── پاک‌سازی تاریخچهٔ محلی (از تنظیمات) ── */
  useEffect(() => {
    if (!clearSignal) return;
    setMsgs({});
    try {
      localStorage.removeItem(CACHE_PREFIX + room);
    } catch {
      /* مهم نیست */
    }
  }, [clearSignal, room]);

  /* ── صدای پیام جدید ── */
  const blip = useCallback(() => {
    if (!settingsRef.current.sound) return;
    try {
      const ac = new AudioContext();
      const now = ac.currentTime;
      const mk = (f: number, t0: number, dur: number) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + t0);
        g.gain.exponentialRampToValueAtTime(0.12, now + t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
        o.connect(g);
        g.connect(ac.destination);
        o.start(now + t0);
        o.stop(now + t0 + dur + 0.02);
      };
      mk(880, 0, 0.09);
      mk(1318, 0.1, 0.12);
      window.setTimeout(() => ac.close(), 600);
    } catch {
      /* بی‌صدا */
    }
  }, []);

  /* ── علامت خوانده شدن ── */
  const publishRead = useCallback(
    (candidateTs?: number) => {
      const now = Date.now();
      if (now - lastReadPub.current < 1500) return;
      const arr = Object.values(msgsRef.current);
      let maxTs = arr.filter((m) => m.senderId !== profile.id && !m.deleted).reduce((a, m) => Math.max(a, m.ts), 0);
      if (candidateTs) maxTs = Math.max(maxTs, candidateTs);
      if (!maxTs) return;
      if ((cursors[profile.id] ?? 0) >= maxTs) return;
      lastReadPub.current = now;
      bus.publishRead(room, profile.id, maxTs);
      setCursors((c) => ({ ...c, [profile.id]: maxTs }));
    },
    [bus, cursors, profile.id, room],
  );

  /* ── رویدادهای شبکه ── */
  useEffect(() => {
    const offEvent = bus.onEvent((topic, data) => {
      const parts = topic.split('/');
      const kind = parts[parts.length - 2]; // m | rd | on | evt (برای evt: 'evt')
      if (kind === 'm') {
        const m = data as unknown as Msg;
        if (!m || !m.id) return;
        setMsgs((prev) => {
          const old = prev[m.id];
          if (old && old.ts > m.ts) return prev;
          return { ...prev, [m.id]: m };
        });
        if (m.senderId !== profile.id && !m.deleted) {
          blip();
          publishRead(m.ts);
          if (!stickBottom.current) setUnread((u) => u + 1);
        }
      } else if (kind === 'rd') {
        const uid = String(data.uid ?? '');
        const ts = Number(data.ts ?? 0);
        if (uid && uid !== profile.id) setCursors((c) => (c[uid] !== undefined && c[uid] >= ts ? c : { ...c, [uid]: ts }));
      } else if (kind === 'on') {
        /* حضور در هدر — اینجا فقط تایپ/حضور سبک */
      } else if (parts[parts.length - 1] === 'evt') {
        if (data.t === 'typing') {
          const uid = String(data.uid ?? '');
          if (uid && uid !== profile.id) {
            const until = Number(data.until ?? 0);
            setTyping((tp) => ({ ...tp, [uid]: { name: String(data.name ?? 'کسی'), until } }));
          }
        }
      }
    });
    const offStatus = bus.onStatus((s) => setOnline(s === 'online'));
    return () => {
      offEvent();
      offStatus();
    };
  }, [bus, blip, profile.id, publishRead]);

  /* ── علامت خواندن هنگام ورود/بازگشت به صفحه ── */
  useEffect(() => {
    const mark = () => {
      if (document.visibilityState === 'visible') publishRead();
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    window.addEventListener('focus', mark);
    return () => {
      document.removeEventListener('visibilitychange', mark);
      window.removeEventListener('focus', mark);
    };
  }, [publishRead]);

  /* ── پاک‌سازی تایپ‌ها ── */
  useEffect(() => {
    const t = window.setInterval(() => {
      setTyping((tp) => {
        const now = Date.now();
        let changed = false;
        const next: typeof tp = {};
        for (const [k, v] of Object.entries(tp)) {
          if (v.until > now) next[k] = v;
          else changed = true;
        }
        return changed ? next : tp;
      });
    }, 900);
    return () => window.clearInterval(t);
  }, []);

  /* ── اسکرول ── */
  const scrollBottom = useCallback((smooth = true) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    stickBottom.current = true;
    setUnread(0);
  }, []);

  useEffect(() => {
    const count = Object.keys(msgs).length;
    if (count && stickBottom.current) scrollBottom(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Object.keys(msgs).length]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    stickBottom.current = near;
    if (near) setUnread(0);
  };

  /* ── ارسال‌ها ── */
  const requireOnline = (): boolean => {
    if (!online) {
      showToast('اتصال برقرار نیست… چند لحظه صبر کنید');
      return false;
    }
    return true;
  };

  const pushMsg = (m: Msg) => {
    setMsgs((prev) => ({ ...prev, [m.id]: m }));
    stickBottom.current = true;
    bus.publishMsg(room, m.id, m, (ok) => {
      if (!ok) showToast('ارسال نشد — اتصال را بررسی کنید');
    });
  };

  const sendText = () => {
    const text = draft.trim();
    if (!text || !requireOnline()) return;
    pushMsg({
      id: newId('m'),
      roomId: room,
      senderId: profile.id,
      senderName: profile.name,
      kind: 'text',
      text: text.slice(0, 4000),
      ts: Date.now(),
    });
    setDraft('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    setPanel('none');
  };

  const sendSticker = (id: string) => {
    if (!requireOnline()) return;
    pushMsg({
      id: newId('m'),
      roomId: room,
      senderId: profile.id,
      senderName: profile.name,
      kind: 'sticker',
      sticker: id,
      ts: Date.now(),
    });
    setPanel('none');
  };

  const sendImage = async (file: File) => {
    if (!requireOnline()) return;
    if (!file.type.startsWith('image/')) {
      showToast('فقط فایل تصویری');
      return;
    }
    try {
      const image = await compressImage(file);
      pushMsg({
        id: newId('m'),
        roomId: room,
        senderId: profile.id,
        senderName: profile.name,
        kind: 'image',
        image,
        ts: Date.now(),
      });
      showToast('عکس ارسال شد ✓');
    } catch {
      showToast('عکس خیلی بزرگ است — کوچک‌تر انتخاب کنید');
    }
  };

  const saveEdit = () => {
    if (!editing) return;
    const text = editing.text.trim();
    if (!text) return;
    setMsgs((prev) => {
      const m = prev[editing.id];
      if (!m) return prev;
      const nm: Msg = { ...m, text, edited: true };
      bus.publishMsg(room, nm.id, nm);
      return { ...prev, [nm.id]: nm };
    });
    setEditing(null);
    showToast('پیام ویرایش شد ✓');
  };

  const doDelete = (id: string) => {
    setMsgs((prev) => {
      const m = prev[id];
      if (!m) return prev;
      const nm: Msg = { ...m, deleted: true, text: undefined, image: undefined, poll: undefined, sticker: undefined, reactions: undefined };
      bus.publishMsg(room, nm.id, nm);
      return { ...prev, [nm.id]: nm };
    });
    setConfirmDel(null);
    setMenuFor(null);
    showToast('پیام حذف شد');
  };

  const toggleReact = (m: Msg, emoji: string) => {
    const cur = m.reactions?.[emoji] ?? [];
    const has = cur.includes(profile.id);
    const nextList = has ? cur.filter((u) => u !== profile.id) : [...cur, profile.id];
    const reactions: Record<string, string[]> = { ...(m.reactions ?? {}) };
    if (nextList.length) reactions[emoji] = nextList;
    else delete reactions[emoji];
    const nm: Msg = { ...m, reactions };
    setMsgs((prev) => ({ ...prev, [nm.id]: nm }));
    bus.publishMsg(room, nm.id, nm);
  };

  const votePoll = (m: Msg, optionId: string) => {
    if (!m.poll || m.poll.closed) return;
    const options = m.poll.options.map((o) => ({ ...o, votes: o.votes.filter((v) => v !== profile.id) }));
    const target = options.find((o) => o.id === optionId);
    if (!target) return;
    if (!m.poll.options.find((o) => o.id === optionId)?.votes.includes(profile.id)) target.votes.push(profile.id);
    const nm: Msg = { ...m, poll: { ...m.poll, options } };
    setMsgs((prev) => ({ ...prev, [nm.id]: nm }));
    bus.publishMsg(room, nm.id, nm);
  };

  const closePoll = (m: Msg) => {
    if (!m.poll) return;
    const nm: Msg = { ...m, poll: { ...m.poll, closed: true } };
    setMsgs((prev) => ({ ...prev, [nm.id]: nm }));
    bus.publishMsg(room, nm.id, nm);
    showToast('نظرسنجی بسته شد');
  };

  const createPoll = (q: string, opts: string[]) => {
    if (!q.trim() || opts.filter((o) => o.trim()).length < 2 || !requireOnline()) return;
    pushMsg({
      id: newId('m'),
      roomId: room,
      senderId: profile.id,
      senderName: profile.name,
      kind: 'poll',
      poll: {
        q: q.trim(),
        closed: false,
        options: opts.filter((o) => o.trim()).map((text) => ({ id: newId('o'), text: text.trim(), votes: [] })),
      },
      ts: Date.now(),
    });
    setPollOpen(false);
    showToast('نظرسنجی ساخته شد ✓');
  };

  /* ── تایپ ── */
  const onDraftChange = (v: string) => {
    setDraft(v);
    const now = Date.now();
    if (v.trim() && now - lastPingT.current > 1500) {
      lastPingT.current = now;
      bus.publishEvt(room, { t: 'typing', uid: profile.id, name: profile.name, until: now + 4200 });
    }
    const el = inputRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(140, el.scrollHeight) + 'px';
    }
  };

  /* ── خروجی ── */
  const sorted = useMemo(() => Object.values(msgs).sort((a, b) => a.ts - b.ts), [msgs]);
  const typingNames = Object.entries(typing)
    .filter(([, v]) => v.until > Date.now())
    .map(([, v]) => v.name);

  const isRead = (m: Msg) =>
    settings.ticks && Object.entries(cursors).some(([uid, ts]) => uid !== profile.id && ts >= m.ts);

  const renderBubble = (m: Msg) => {
    const mine = m.senderId === profile.id;

    if (m.deleted) {
      return (
        <div className={`max-w-[85%] lg:max-w-[60%] rounded-2xl px-4 py-2.5 border border-dashed border-white/20 text-white/45 text-sm italic ${mine ? 'self-start' : 'self-end'}`}>
          پیام حذف شد 🚫
        </div>
      );
    }

    const body = () => {
      if (m.kind === 'sticker') {
        const st = stickerById(m.sticker ?? '');
        if (!st) return null;
        return (
          <div
            className="w-44 sm:w-52 rounded-3xl p-4 shadow-lg flex flex-col items-center justify-center gap-2 border border-white/15"
            style={{ background: `linear-gradient(135deg, ${st.from}, ${st.to})` }}
          >
            <span className="text-5xl drop-shadow-lg">{st.emoji}</span>
            <span className="text-white font-black text-xl text-center leading-7 drop-shadow">{st.text}</span>
          </div>
        );
      }
      if (m.kind === 'image' && m.image) {
        return (
          <button onClick={() => setLightbox(m.image!)} className="block rounded-2xl overflow-hidden border border-white/15 max-w-[260px] hover:brightness-110 transition">
            <img src={m.image} alt="عکس پیام" className="w-full h-auto max-h-72 object-cover" />
          </button>
        );
      }
      if (m.kind === 'poll' && m.poll) {
        const total = m.poll.options.reduce((a, o) => a + o.votes.length, 0) || 0;
        return (
          <div className="w-64 sm:w-72 rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs text-white/60 font-bold">
              <BarChart3 className="w-3.5 h-3.5" /> نظرسنجی {m.poll.closed && '— بسته'}
            </div>
            <div className="font-black text-sm leading-6">{m.poll.q}</div>
            {m.poll.options.map((o) => {
              const pct = total ? Math.round((o.votes.length / total) * 100) : 0;
              const voted = o.votes.includes(profile.id);
              return (
                <button
                  key={o.id}
                  onClick={() => !m.poll!.closed && votePoll(m, o.id)}
                  disabled={m.poll!.closed}
                  className={`relative w-full rounded-xl overflow-hidden text-right px-3 py-2 text-sm border transition-all ${
                    voted ? 'border-transparent' : 'border-white/20 hover:border-white/40 bg-white/5'
                  } ${m.poll!.closed ? 'cursor-default' : 'active:scale-[.98]'}`}
                  style={voted ? { background: settings.accent } : undefined}
                >
                  <span className="relative z-10 flex items-center justify-between gap-2">
                    <span className="font-bold">{o.text}</span>
                    <span className="text-xs opacity-90">{faNum(pct)}٪</span>
                  </span>
                  {!voted && total > 0 && (
                    <span className="absolute inset-y-0 right-0 bg-white/15 transition-all" style={{ width: `${pct}%` }} />
                  )}
                </button>
              );
            })}
            <div className="text-[11px] text-white/50 flex items-center justify-between">
              <span>{faNum(total)} رأی</span>
              {mine && !m.poll.closed && (
                <button onClick={() => closePoll(m)} className="text-rose-300 hover:text-rose-200 font-bold">
                  بستن نظرسنجی
                </button>
              )}
            </div>
          </div>
        );
      }
      return (
        <div
          className={`max-w-[85%] lg:max-w-[55%] rounded-3xl px-4 py-2.5 text-[15px] leading-7 whitespace-pre-wrap break-words shadow-md ${
            mine ? 'text-white rounded-tr-lg' : 'bg-white/10 text-white/95 rounded-tl-lg border border-white/10'
          }`}
          style={mine ? { background: settings.accent } : undefined}
        >
          {m.text}
        </div>
      );
    };

    const reactions = Object.entries(m.reactions ?? {}).filter(([, users]) => users.length);

    return (
      <div className={`group relative flex flex-col gap-1 max-w-full ${mine ? 'items-start' : 'items-end'}`} data-msg-id={m.id}>
        <div className={`flex items-end gap-2 max-w-full ${mine ? 'flex-row' : 'flex-row'}`}>
          {!mine && (
            <div
              className="w-8 h-8 rounded-full shrink-0 grid place-items-center text-sm font-black border border-white/20 mb-1"
              style={{ background: '#334155' }}
              title={m.senderName}
            >
              {m.senderName.slice(0, 1)}
            </div>
          )}
          <div className="relative max-w-full">
            {editing?.id === m.id ? (
              <div className="w-64 sm:w-80 rounded-2xl bg-white/10 border border-lilac-400/60 p-2 space-y-2">
                <textarea
                  value={editing.text}
                  onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                  rows={3}
                  autoFocus
                  className="w-full bg-black/40 rounded-xl px-3 py-2 text-sm text-white resize-none outline-none border border-white/10 focus:border-lilac-400/60"
                />
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs">
                    لغو
                  </button>
                  <button onClick={saveEdit} className="px-3 py-1.5 rounded-lg text-white text-xs font-black" style={{ background: settings.accent }}>
                    ذخیره
                  </button>
                </div>
              </div>
            ) : (
              <>
                {body()}
                {/* meta */}
                <div className={`flex items-center gap-1.5 px-1.5 text-[10px] text-white/45 mt-0.5 ${mine ? 'justify-start' : 'justify-end'}`}>
                  <span>{fmtTime(m.ts)}</span>
                  {m.edited && <span>• ویرایش شد</span>}
                  {mine && settings.ticks && (
                    <span className="inline-flex" title={isRead(m) ? 'خوانده شد' : 'ارسال شد'}>
                      {isRead(m) ? (
                        <CheckCheck className="w-3.5 h-3.5" style={{ color: settings.accent }} />
                      ) : (
                        <CheckCheck className="w-3.5 h-3.5 text-white/50" />
                      )}
                    </span>
                  )}
                  {mine && !settings.ticks && <Check className="w-3.5 h-3.5 text-white/50" />}
                </div>

                {/* دکمهٔ عملیات */}
                {!m.deleted && (
                  <button
                    onClick={() => {
                      setMenuFor(menuFor === m.id ? null : m.id);
                      setConfirmDel(null);
                    }}
                    className={`absolute -top-2 ${mine ? 'left-0' : 'right-0'} w-6 h-6 rounded-full bg-slate-800 border border-white/20 text-white/70 hover:text-white grid place-items-center text-xs opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity ${menuFor === m.id ? 'opacity-100' : ''}`}
                    title="عملیات پیام"
                  >
                    ⋯
                  </button>
                )}

                {/* منوی عملیات */}
                {menuFor === m.id && (
                  <div className={`absolute z-30 top-7 ${mine ? 'left-0' : 'right-0'} rounded-2xl bg-slate-900/95 border border-white/15 shadow-2xl shadow-black/60 p-2 w-44 backdrop-blur`}>
                    <div className="grid grid-cols-4 gap-1 mb-1.5">
                      {REACTIONS.map((r) => (
                        <button
                          key={r}
                          onClick={() => {
                            toggleReact(m, r);
                            setMenuFor(null);
                          }}
                          className="h-9 rounded-lg bg-white/10 hover:bg-white/25 text-lg transition-all hover:scale-110 active:scale-95"
                          title={`ری‌اکشن ${r}`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    {mine && confirmDel !== m.id && (
                      <button
                        onClick={() => {
                          setMenuFor(null);
                          setEditing({ id: m.id, text: m.text ?? '' });
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs mb-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> ویرایش پیام
                      </button>
                    )}
                    {mine && confirmDel !== m.id && (
                      <button onClick={() => setConfirmDel(m.id)} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-xs">
                        <Trash2 className="w-3.5 h-3.5" /> حذف پیام
                      </button>
                    )}
                    {mine && confirmDel === m.id && (
                      <div className="text-[11px] text-white/70 space-y-1.5 px-1">
                        <div>پیام حذف شود؟</div>
                        <div className="flex gap-1.5">
                          <button onClick={() => doDelete(m.id)} className="flex-1 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold">
                            بله
                          </button>
                          <button onClick={() => setConfirmDel(null)} className="flex-1 py-1.5 rounded-lg bg-white/15 hover:bg-white/25">
                            خیر
                          </button>
                        </div>
                      </div>
                    )}
                    {!mine && <div className="text-[10px] text-white/40 px-1 pb-0.5">فقط ری‌اکشن برای پیام دیگران</div>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ری‌اکشن‌ها */}
        {reactions.length > 0 && (
          <div className={`flex flex-wrap gap-1 px-1 ${mine ? 'self-start' : 'self-end'}`}>
            {reactions.map(([emoji, users]) => {
              const active = users.includes(profile.id);
              return (
                <button
                  key={emoji}
                  onClick={() => toggleReact(m, emoji)}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs border transition-all hover:scale-105 active:scale-95 ${
                    active ? 'bg-white/20 border-white/40' : 'bg-white/10 border-white/15'
                  }`}
                  title={users.length === 1 ? 'ری‌اکشن' : `${faNum(users.length)} ری‌اکشن`}
                >
                  <span className="text-sm leading-none">{emoji}</span>
                  {users.length > 1 && <span className="text-white/70">{faNum(users.length)}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /* ── جداکنندهٔ تاریخ ── */
  let lastDay = '';

  return (
    <div className="flex flex-col h-full relative bg-[#0a0a0c]">
      {/* لیست پیام‌ها */}
      <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-3">
        {sorted.length === 0 && (
          <div className="h-full grid place-items-center">
            <div className="text-center bg-white/5 border border-white/10 rounded-3xl px-8 py-7 max-w-sm">
              <div className="text-4xl mb-2">💬</div>
              <p className="font-black">اتاق خالی است</p>
              <p className="text-sm text-white/55 mt-1.5 leading-6">اولین پیام را بفرستید یا لینک اتاق را برای دوستتان بفرستید تا بیاید.</p>
            </div>
          </div>
        )}
        {sorted.map((m) => {
          const day = fmtDay(m.ts);
          const showDay = day !== lastDay;
          lastDay = day;
          const idx = sorted.findIndex((x) => x.id === m.id);
          const prev = idx > 0 ? sorted[idx - 1] : null;
          const showName = m.senderId !== profile.id && (!prev || prev.senderId !== m.senderId);
          return (
            <div key={m.id} className="space-y-1">
              {showDay && (
                <div className="flex justify-center my-3">
                  <span className="text-[11px] bg-white/10 border border-white/10 text-white/60 px-3.5 py-1 rounded-full backdrop-blur">{day}</span>
                </div>
              )}
              {m.senderId !== profile.id && showName && (
                <div className="text-[11px] text-white/45 px-10 mb-0.5">{m.senderName}</div>
              )}
              {renderBubble(m)}
            </div>
          );
        })}
      </div>

      {/* دکمهٔ پرش به آخر */}
      {unread > 0 && (
        <button
          onClick={() => scrollBottom()}
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 rounded-full px-4 py-2 text-xs font-black shadow-xl border border-white/20"
          style={{ background: settings.accent }}
        >
          {faNum(unread)} پیام جدید ↓
        </button>
      )}

      {/* نوار تایپ */}
      {typingNames.length > 0 && (
        <div className="px-4 sm:px-6 pb-1 text-xs text-white/55 flex items-center gap-2">
          <span className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full bg-white/70 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
          <span>{typingNames.join('، ')} در حال نوشتن…</span>
        </div>
      )}

      {/* نوار ورودی */}
      <div className="border-t border-white/10 bg-black/50 backdrop-blur px-2.5 sm:px-4 py-3">
        <div className="flex items-end gap-2">
          {/* سنجاق — سمت راست کادر */}
          <div className="relative">
            <button
              onClick={() => setPanel(panel === 'attach' ? 'none' : 'attach')}
              className={`w-11 h-11 shrink-0 rounded-full grid place-items-center transition-all active:scale-95 ${
                panel === 'attach' ? 'text-white' : 'bg-white/10 text-white/75 hover:bg-white/20'
              }`}
              style={panel === 'attach' ? { background: settings.accent } : undefined}
              title="پیوست"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            {panel === 'attach' && (
              <div className="absolute bottom-14 right-0 z-40 rounded-2xl bg-slate-900/95 border border-white/15 shadow-2xl shadow-black/60 p-2 w-40 backdrop-blur space-y-1.5">
                <button
                  onClick={() => {
                    setPanel('none');
                    fileRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm transition-colors"
                >
                  <ImageIcon className="text-sky-300" style={{ width: 18, height: 18 }} /> عکس بفرست
                </button>
                <button
                  onClick={() => {
                    setPanel('none');
                    setPollOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-amber-300" /> نظرسنجی بساز
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void sendImage(f);
                e.target.value = '';
              }}
            />
          </div>

          {/* کادر متن */}
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendText();
              }
            }}
            rows={1}
            placeholder="پیام بنویسید…"
            className="flex-1 resize-none rounded-3xl bg-white/10 border border-white/15 px-4 py-3 text-[15px] text-white placeholder-white/40 outline-none focus:border-white/30 transition-colors max-h-36"
          />

          {/* استیکر */}
          <button
            onClick={() => setPanel(panel === 'stickers' ? 'none' : 'stickers')}
            className={`w-11 h-11 shrink-0 rounded-full grid place-items-center transition-all active:scale-95 ${
              panel === 'stickers' ? 'text-white' : 'bg-white/10 text-white/75 hover:bg-white/20'
            }`}
            style={panel === 'stickers' ? { background: settings.accent } : undefined}
            title="استیکر"
          >
            <Smile className="w-5 h-5" />
          </button>

          {/* ارسال */}
          <button
            onClick={sendText}
            disabled={!draft.trim()}
            className="w-11 h-11 shrink-0 rounded-full grid place-items-center text-white transition-all active:scale-95 disabled:opacity-40 shadow-lg"
            style={{ background: draft.trim() ? settings.accent : '#334155' }}
            title="ارسال"
          >
            <SendIcon className="w-5 h-5 -scale-x-100" />
          </button>
        </div>

        {/* پنل استیکر */}
        {panel === 'stickers' && (
          <div className="mt-2.5 rounded-3xl bg-slate-900/95 border border-white/15 p-3 backdrop-blur">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-black text-white/70">استیکرهای جهانگیری 🎉</span>
              <button onClick={() => setPanel('none')} className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 grid place-items-center">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto">
              {STICKERS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => sendSticker(s.id)}
                  className="rounded-2xl p-2.5 flex flex-col items-center gap-1 border border-white/15 hover:scale-105 active:scale-95 transition-transform"
                  style={{ background: `linear-gradient(135deg, ${s.from}, ${s.to})` }}
                  title={s.text}
                >
                  <span className="text-2xl">{s.emoji}</span>
                  <span className="text-[11px] font-black text-white text-center leading-4 drop-shadow">{s.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* دیالوگ نظرسنجی */}
      {pollOpen && <PollDialog accent={settings.accent} onClose={() => setPollOpen(false)} onCreate={createPoll} />}

      {/* نمایش بزرگ عکس */}
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 grid place-items-center p-6" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="نمایش عکس" className="max-w-full max-h-full rounded-2xl shadow-2xl" />
          <button className="absolute top-5 left-5 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center hover:bg-white/25" title="بستن">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* تولتیپ */}
      {toast && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border border-white/20 text-white text-sm px-5 py-2.5 rounded-xl shadow-2xl pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ───────── دیالوگ ساخت نظرسنجی ───────── */
function PollDialog({ accent, onClose, onCreate }: { accent: string; onClose: () => void; onCreate: (q: string, opts: string[]) => void }) {
  const [q, setQ] = useState('');
  const [opts, setOpts] = useState(['', '']);
  return (
    <div className="fixed inset-0 z-40 bg-black/70 grid place-items-center p-5 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-5 shadow-2xl space-y-3.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-black">ساخت نظرسنجی 📊</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 grid place-items-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="سوال نظرسنجی…"
          className="w-full rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-sm outline-none focus:border-white/30"
          autoFocus
        />
        {opts.map((o, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={o}
              onChange={(e) => setOpts(opts.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={`گزینه ${i + 1}…`}
              className="flex-1 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-sm outline-none focus:border-white/30"
            />
            {opts.length > 2 && (
              <button onClick={() => setOpts(opts.filter((_, j) => j !== i))} className="w-10 rounded-xl bg-white/10 hover:bg-rose-500/40 grid place-items-center" title="حذف گزینه">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
        {opts.length < 4 && (
          <button onClick={() => setOpts([...opts, ''])} className="text-xs text-white/60 hover:text-white border border-dashed border-white/25 rounded-xl w-full py-2">
            + گزینه دیگر
          </button>
        )}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 rounded-xl bg-white/15 hover:bg-white/25 py-2.5 text-sm">
            انصراف
          </button>
          <button
            onClick={() => onCreate(q, opts)}
            disabled={!q.trim() || opts.filter((o) => o.trim()).length < 2}
            className="flex-1 rounded-xl py-2.5 text-sm font-black text-white disabled:opacity-40 transition-all active:scale-95"
            style={{ background: accent }}
          >
            ساخت نظرسنجی
          </button>
        </div>
      </div>
    </div>
  );
}
