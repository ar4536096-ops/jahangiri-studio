import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  LogOut,
  MessageCircle,
  QrCode,
  Settings as SettingsIcon,
  Sparkles,
  Trash2,
  User,
  Wifi,
} from 'lucide-react';
import ChatView from './ChatView';
import { MessengerBus, statusLabel, type BusStatus } from './bus';
import {
  ACCENT_COLORS,
  AVATAR_COLORS,
  AVATAR_EMOJIS,
  loadProfile,
  loadSettings,
  makeRoomCode,
  newId,
  saveProfile,
  saveSettings,
  validRoomCode,
  type Profile,
  type Settings,
} from './types';

interface Props {
  onMenu: () => void;
  initialRoom: string | null;
}

type Tab = 'chat' | 'profile' | 'settings';

const iOSFont = `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', 'Vazirmatn', Roboto, Helvetica, Arial, sans-serif`;

export default function MessengerPage({ onMenu, initialRoom }: Props) {
  const [profile, setProfile] = useState<Profile | null>(() => loadProfile());
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [tab, setTab] = useState<Tab>('chat');
  const [room, setRoom] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState<string>(initialRoom ?? '');
  const [status, setStatus] = useState<BusStatus>('offline');
  const [broker, setBroker] = useState('');
  const [presence, setPresence] = useState<Record<string, { on: boolean; name: string; ts: number }>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [clearSignal, setClearSignal] = useState(0);
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [wipeConfirm, setWipeConfirm] = useState(false);
  const toastTimer = useRef(0);
  const busRef = useRef<MessengerBus | null>(null);
  if (!busRef.current) busRef.current = new MessengerBus();
  const bus = busRef.current;
  const initialHandled = useRef(false);

  const showToast = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  /* ── لینک دعوت: پارامتر را یک بار می‌خوانیم و از آدرس پاک می‌کنیم ── */
  useEffect(() => {
    if (initialHandled.current) return;
    initialHandled.current = true;
    if (initialRoom) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      } catch {
        /* مهم نیست */
      }
    }
  }, [initialRoom]);

  /* ── اتصال/قطع اتاق ── */
  useEffect(() => {
    if (room && profile) {
      bus.join(room, profile.id, profile.name);
    } else {
      bus.leave();
      setPresence({});
    }
    return () => {
      /* تمیزکاری در unmount/تغییر */
    };
  }, [room, profile, bus]);

  useEffect(() => {
    const off = bus.onStatus((s, b) => {
      setStatus(s);
      setBroker(b);
    });
    return off;
  }, [bus]);

  /* ── حضور اعضا ── */
  useEffect(() => {
    if (!room) return;
    const off = bus.onEvent((topic, data) => {
      if (topic.split('/').slice(-2)[0] === 'on') {
        const uid = String(data.uid ?? '');
        if (uid) setPresence((p) => ({ ...p, [uid]: { on: !!data.on, name: String(data.name ?? ''), ts: Number(data.ts ?? 0) } }));
      }
    });
    return off;
  }, [bus, room]);

  const onlineCount = Object.values(presence).filter((p) => p.on).length;

  const updateProfile = (p: Profile) => {
    setProfile(p);
    saveProfile(p);
  };

  const updateSettings = (patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const copy = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      showToast('کپی انجام نشد — دستی کپی کنید');
    }
  };

  const roomLink = room ? `${window.location.origin}${window.location.pathname}?room=${room}` : '';

  const enterRoom = (raw: string) => {
    const code = validRoomCode(raw);
    if (!code) {
      showToast('کد اتاق معتبر نیست (۴ تا ۱۲ حرف و عدد)');
      return;
    }
    setRoom(code);
    setTab('chat');
    showToast(`به اتاق ${code} پیوستید ✓`);
  };

  /* ───────── ثبت‌نام اولیه ───────── */
  if (!profile) {
    return (
      <RegisterDialog
        font={iOSFont}
        onDone={(p) => {
          updateProfile(p);
          showToast(`خوش آمدی ${p.name} ✨`);
        }}
      />
    );
  }

  /* ───────── بدون اتاق → صفحهٔ ورود/ساخت ───────── */
  if (!room) {
    return (
      <div className="min-h-screen text-white flex flex-col" style={{ fontFamily: iOSFont, background: '#08080a' }}>
        <TopBar onMenu={onMenu} status={status} broker={broker} />
        <div className="flex-1 grid place-items-center px-5 py-8">
          <div className="w-full max-w-md space-y-5">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto rounded-[28px] bg-gradient-to-br from-green-400 to-emerald-600 grid place-items-center shadow-2xl shadow-green-500/25 mb-4">
                <MessageCircle className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-2xl font-black">پیام‌رسان جهانگیری</h1>
              <p className="text-sm text-white/55 mt-1.5 leading-6">با کد یا لینک اتاق، گفتگوی واقعی و زنده را شروع کنید.</p>
            </div>

            {initialRoom && (
              <div className="rounded-3xl border border-green-400/40 bg-green-500/10 p-4 text-center space-y-2.5">
                <div className="text-xs text-green-300 font-bold">از لینک دعوت وارد می‌شوید</div>
                <div className="text-2xl font-black tracking-[.3em] font-mono" dir="ltr">
                  {initialRoom}
                </div>
                <button
                  onClick={() => enterRoom(initialRoom)}
                  className="w-full rounded-2xl bg-gradient-to-r from-green-400 to-emerald-500 text-white font-black py-3 hover:brightness-110 active:scale-[.98] transition-all shadow-lg shadow-emerald-500/25"
                >
                  ورود سریع به اتاق
                </button>
              </div>
            )}

            <div className="rounded-3xl bg-white/[0.06] border border-white/10 p-5 space-y-3 backdrop-blur">
              <label className="block text-xs font-bold text-white/60">
                کد اتاق
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && enterRoom(joinCode)}
                  placeholder="مثلاً K7M2QX9"
                  dir="ltr"
                  className="mt-1.5 w-full rounded-2xl bg-black/50 border border-white/15 px-4 py-3.5 text-center text-xl font-mono tracking-[.35em] text-white outline-none focus:border-green-400/60 transition-colors placeholder:text-white/25 placeholder:tracking-normal placeholder:text-base"
                />
              </label>
              <button
                onClick={() => enterRoom(joinCode)}
                className="w-full rounded-2xl bg-white/15 hover:bg-white/25 font-black py-3 transition-colors"
              >
                ورود به اتاق
              </button>
            </div>

            <div className="relative flex items-center gap-3 px-2">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-xs text-white/40">یا</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              onClick={() => enterRoom(makeRoomCode())}
              className="w-full rounded-3xl bg-gradient-to-r from-green-400 to-emerald-500 text-white font-black py-4 hover:brightness-110 active:scale-[.98] transition-all shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              ساخت اتاق جدید
            </button>

            <p className="text-[11px] text-white/40 text-center leading-6 px-4">
              بعد از ساخت، «لینک اتاق» را برای دوستتان بفرستید — او با رمز سایت وارد می‌شود، ثبت‌نام می‌کند و مستقیم به همین اتاق می‌آید.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ───────── داخل اتاق ───────── */
  return (
    <div className="h-screen flex flex-col text-white overflow-hidden" style={{ fontFamily: iOSFont, background: '#08080a' }}>
      <style>{`
        @keyframes msgEdgeMove { 0% { background-position: 0% 50%; } 50% { background-position: 300% 50%; } 100% { background-position: 0% 50%; } }
        .msg-edge { position: relative; }
        .msg-edge::after {
          content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1.5px;
          background: linear-gradient(100deg, #22d3ee, #a5f3fc, #67e8f9, #e0f2fe, #22d3ee, #a5f3fc, #22d3ee);
          background-size: 300% 100%;
          animation: msgEdgeMove 4s linear infinite;
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude;
          pointer-events: none;
        }
        @keyframes msgIn { from { opacity: 0; transform: translateY(10px) scale(0.97); } to { opacity: 1; transform: none; } }
        .msg-in { animation: msgIn 0.26s cubic-bezier(0.2, 0.85, 0.3, 1); }
        @keyframes msgStickerPop { 0% { transform: scale(0.5); opacity: 0; } 60% { transform: scale(1.12); } 100% { transform: scale(1); opacity: 1; } }
        .msg-sticker-emoji { animation: msgStickerPop 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.4); }
        @keyframes msgGlowPulse { 0%, 100% { box-shadow: 0 0 10px -3px rgba(34, 211, 238, 0.55); } 50% { box-shadow: 0 0 18px -3px rgba(34, 211, 238, 0.9); } }
        .msg-active-glow { animation: msgGlowPulse 2.4s ease-in-out infinite; }
      `}</style>
      <TopBar onMenu={onMenu} status={status} broker={broker}>
        <button
          onClick={() => copy(roomLink, 'لینک اتاق کپی شد ✓')}
          className="flex items-center gap-1.5 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 text-xs transition-colors"
          title="کپی لینک اتاق"
        >
          <span className="font-mono tracking-widest text-cyan-300 font-black" dir="ltr">
            {room}
          </span>
          <Copy className="w-3.5 h-3.5 text-white/60" />
        </button>
        <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-cyan-100/85 bg-cyan-500/10 rounded-full px-3 py-1.5 border border-cyan-400/30">
          <Wifi className="w-3.5 h-3.5" style={{ color: status === 'online' ? '#34d399' : status === 'connecting' ? '#fbbf24' : '#f87171' }} />
          {statusLabel(status)}
          {onlineCount > 0 && ` • ${onlineCount.toLocaleString('fa-IR')} نفر آنلاین`}
        </span>
      </TopBar>

      <div className="flex-1 flex min-h-0">
        {/* ریل شناور دسکتاپ */}
        <nav className="hidden lg:flex flex-col items-center gap-2 w-20 shrink-0 py-4">
          <div className="msg-edge rounded-3xl bg-white/[0.07] backdrop-blur-xl p-2 flex flex-col gap-1.5 w-16 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.9)]">
            <NavBtn active={tab === 'chat'} onClick={() => setTab('chat')} label="پیام‌ها" icon={<MessageCircle className="w-5 h-5" />} />
            <NavBtn active={tab === 'profile'} onClick={() => setTab('profile')} label="حساب" icon={<User className="w-5 h-5" />} />
            <NavBtn active={tab === 'settings'} onClick={() => setTab('settings')} label="تنظیمات" icon={<SettingsIcon className="w-5 h-5" />} />
          </div>
          <button
            onClick={() => {
              setLeaveConfirm(true);
              setTab('settings');
            }}
            className="mt-auto w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 grid place-items-center text-white/50 hover:text-white transition-colors"
            title="خروج از اتاق"
          >
            <LogOut className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
          </button>
        </nav>

        {/* محتوا */}
        <main className="flex-1 min-w-0 flex flex-col min-h-0 pb-20 lg:pb-0">
          {tab === 'chat' && (
            <ChatView room={room} profile={profile} settings={settings} bus={bus} clearSignal={clearSignal} />
          )}
          {tab === 'profile' && (
            <ProfileView
              profile={profile}
              settings={settings}
              room={room}
              roomLink={roomLink}
              online={onlineCount}
              onSave={updateProfile}
              onCopy={copy}
              onToast={showToast}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              settings={settings}
              onChange={updateSettings}
              room={room}
              roomLink={roomLink}
              status={status}
              broker={broker}
              leaveConfirm={leaveConfirm}
              setLeaveConfirm={setLeaveConfirm}
              wipeConfirm={wipeConfirm}
              setWipeConfirm={setWipeConfirm}
              onLeave={() => {
                setRoom(null);
                setLeaveConfirm(false);
                setJoinCode('');
                showToast('از اتاق خارج شدید');
              }}
              onWipe={() => {
                try {
                  localStorage.removeItem('jahan.msg.cache.' + room);
                } catch {
                  /* مهم نیست */
                }
                setClearSignal((n) => n + 1);
                setWipeConfirm(false);
                showToast('تاریخچهٔ محلی این دستگاه پاک شد');
              }}
              onCopy={copy}
            />
          )}
        </main>
      </div>

      {/* نوار پایین شناور موبایل */}
      <nav data-mobile-bar className="msg-edge lg:hidden fixed left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full bg-slate-900/95 backdrop-blur-xl px-2.5 py-1.5 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.95)]">
        <MobileTab active={tab === 'chat'} onClick={() => setTab('chat')} label="پیام‌ها" icon={<MessageCircle style={{ width: 18, height: 18 }} />} />
        <MobileTab active={tab === 'profile'} onClick={() => setTab('profile')} label="حساب" icon={<User style={{ width: 18, height: 18 }} />} />
        <MobileTab active={tab === 'settings'} onClick={() => setTab('settings')} label="تنظیمات" icon={<SettingsIcon style={{ width: 18, height: 18 }} />} />
      </nav>
      <style>{`@media (max-width: 1023px) { nav[data-mobile-bar] { bottom: max(0.75rem, env(safe-area-inset-bottom)); } }`}</style>

      {toast && (
        <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 border border-white/20 text-white text-sm px-5 py-2.5 rounded-xl shadow-2xl pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ───────── نوار بالا ───────── */
function TopBar({ onMenu, status, broker, children }: { onMenu: () => void; status: BusStatus; broker: string; children?: React.ReactNode }) {
  return (
    <header className="relative shrink-0 border-b border-white/10 bg-gradient-to-l from-cyan-500/[0.14] via-black/80 to-black/80 backdrop-blur-xl px-3 sm:px-4 py-2.5 flex items-center gap-2.5">
      {/* خط نورانی یخی زیر هدر */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
      <button
        onClick={onMenu}
        className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 hover:text-cyan-200 grid place-items-center transition-all active:scale-95"
        title="بازگشت به منو"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div className="w-9 h-9 rounded-2xl bg-cyan-400/15 ring-1 ring-cyan-300/40 grid place-items-center text-cyan-200 shrink-0 shadow-[0_0_16px_-6px_rgba(34,211,238,0.8)]">
        <MessageCircle className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="font-black text-sm sm:text-base leading-tight bg-gradient-to-l from-cyan-200 via-white to-white bg-clip-text text-transparent">
          پیام‌رسان جهانگیری
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-white/50">
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: status === 'online' ? '#34d399' : status === 'connecting' ? '#fbbf24' : '#f87171' }}
          />
          {statusLabel(status)}
          {broker && status === 'online' && <span className="text-cyan-200/40">• {broker}</span>}
        </div>
      </div>
      <div className="flex-1" />
      {children}
    </header>
  );
}

/* ───────── دکمهٔ ریل دسکتاپ ───────── */
function NavBtn({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[9px] font-bold transition-all active:scale-95 ${
        active
          ? 'text-cyan-200 bg-cyan-400/15 ring-1 ring-cyan-300/50 msg-active-glow'
          : 'text-white/55 hover:text-white hover:bg-white/10'
      }`}
      title={label}
    >
      {icon}
      {label}
    </button>
  );
}

/* ───────── تب موبایل ───────── */
function MobileTab({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 min-w-20 py-1.5 rounded-full text-[10px] font-bold transition-all active:scale-95 ${
        active ? 'text-cyan-200 bg-cyan-400/15 ring-1 ring-cyan-300/50 msg-active-glow' : 'text-white/55 hover:text-white'
      }`}
      title={label}
    >
      {icon}
      {label}
    </button>
  );
}

/* ───────── ثبت‌نام ───────── */
function RegisterDialog({ onDone, font }: { onDone: (p: Profile) => void; font: string }) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(AVATAR_EMOJIS[0]);
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  return (
    <div className="min-h-screen grid place-items-center px-5 py-8 text-white" style={{ fontFamily: font, background: '#08080a' }}>
      <div className="w-full max-w-md rounded-[32px] bg-white/[0.06] border border-white/10 p-6 sm:p-7 shadow-2xl space-y-5 backdrop-blur">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-full grid place-items-center text-3xl border-4 border-white/15 mb-3" style={{ background: color }}>
            {emoji}
          </div>
          <h1 className="text-xl font-black">ثبت‌نام در پیام‌رسان</h1>
          <p className="text-sm text-white/50 mt-1">یک بار ثبت‌نام کنید؛ برای همیشه روی همین دستگاه ذخیره می‌شود.</p>
        </div>
        <label className="block text-xs font-bold text-white/60">
          نام نمایشی
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 20))}
            onKeyDown={(e) => e.key === 'Enter' && name.trim() && onDone({ id: newId('u'), name: name.trim(), emoji, color, bio: '' })}
            placeholder="مثلاً علی"
            autoFocus
            className="mt-1.5 w-full rounded-2xl bg-black/50 border border-white/15 px-4 py-3 text-base outline-none focus:border-green-400/60 transition-colors"
          />
        </label>
        <div>
          <div className="text-xs font-bold text-white/60 mb-2">آواتار</div>
          <div className="grid grid-cols-8 gap-1.5">
            {AVATAR_EMOJIS.map((e) => (
              <button
                key={e}
                onClick={() => setEmoji(e)}
                className={`aspect-square rounded-xl text-xl grid place-items-center transition-all hover:scale-110 ${emoji === e ? 'bg-white/25 ring-2 ring-green-400' : 'bg-white/10'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-xs font-bold text-white/60 mb-2">رنگ</div>
          <div className="flex gap-2 flex-wrap">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-9 h-9 rounded-full transition-transform hover:scale-110 ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#08080a] scale-110' : ''}`}
                style={{ background: c }}
                title="رنگ آواتار"
              />
            ))}
          </div>
        </div>
        <button
          onClick={() => name.trim() && onDone({ id: newId('u'), name: name.trim(), emoji, color, bio: '' })}
          disabled={!name.trim()}
          className="w-full rounded-2xl bg-gradient-to-r from-green-400 to-emerald-500 text-white font-black py-3.5 disabled:opacity-40 hover:brightness-110 active:scale-[.98] transition-all shadow-lg shadow-emerald-500/25"
        >
          ثبت‌نام و شروع
        </button>
      </div>
    </div>
  );
}

/* ───────── حساب کاربری ───────── */
function ProfileView({
  profile,
  settings,
  room,
  roomLink,
  online,
  onSave,
  onCopy,
  onToast,
}: {
  profile: Profile;
  settings: Settings;
  room: string;
  roomLink: string;
  online: number;
  onSave: (p: Profile) => void;
  onCopy: (t: string, m: string) => void;
  onToast: (m: string) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [emoji, setEmoji] = useState(profile.emoji);
  const [color, setColor] = useState(profile.color);

  const stats = (() => {
    try {
      const raw = localStorage.getItem('jahan.msg.cache.' + room);
      const arr = raw ? (JSON.parse(raw) as { senderId: string; kind: string }[]) : [];
      const mine = arr.filter((m) => m.senderId === profile.id);
      return { total: arr.length, mine: mine.length, stickers: mine.filter((m) => m.kind === 'sticker').length };
    } catch {
      return { total: 0, mine: 0, stickers: 0 };
    }
  })();

  const dirty = name !== profile.name || bio !== profile.bio || emoji !== profile.emoji || color !== profile.color;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-lg mx-auto space-y-5 pb-8">
        <div className="rounded-[28px] bg-white/[0.06] border border-white/10 p-6 text-center space-y-4">
          <div className="w-24 h-24 mx-auto rounded-full grid place-items-center text-5xl border-4 border-white/15 shadow-xl" style={{ background: color }}>
            {emoji}
          </div>
          <div>
            <div className="text-xl font-black">{profile.name}</div>
            <div className="text-xs text-white/45 mt-0.5">حساب کاربری شما</div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <StatBox value={stats.mine.toLocaleString('fa-IR')} label="پیام شما" />
            <StatBox value={stats.stickers.toLocaleString('fa-IR')} label="استیکر" />
            <StatBox value={online.toLocaleString('fa-IR')} label="آنلاین" />
          </div>
        </div>

        <div className="rounded-[28px] bg-white/[0.06] border border-white/10 p-5 space-y-4">
          <div className="text-sm font-black flex items-center gap-2">
            <User className="w-4 h-4" /> ویرایش اطلاعات
          </div>
          <label className="block text-xs font-bold text-white/55">
            نام نمایشی
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 20))}
              className="mt-1.5 w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 text-sm outline-none focus:border-green-400/60"
            />
          </label>
          <label className="block text-xs font-bold text-white/55">
            بیو
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 80))}
              placeholder="یک جمله دربارهٔ خودتان…"
              className="mt-1.5 w-full rounded-2xl bg-black/40 border border-white/15 px-4 py-3 text-sm outline-none focus:border-green-400/60"
            />
          </label>
          <div>
            <div className="text-xs font-bold text-white/55 mb-2">آواتار</div>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATAR_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  className={`aspect-square rounded-xl text-lg grid place-items-center transition-all hover:scale-110 ${emoji === e ? 'bg-white/25 ring-2 ring-green-400' : 'bg-white/10'}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0f0f12] scale-110' : ''}`}
                style={{ background: c }}
                title="رنگ"
              />
            ))}
          </div>
          <button
            onClick={() => {
              if (!name.trim()) return;
              onSave({ ...profile, name: name.trim(), bio, emoji, color });
              onToast('اطلاعات ذخیره شد ✓');
            }}
            disabled={!dirty || !name.trim()}
            className="w-full rounded-2xl font-black py-3 text-white disabled:opacity-40 transition-all active:scale-[.98]"
            style={{ background: settings.accent }}
          >
            ذخیرهٔ تغییرات
          </button>
        </div>

        <div className="rounded-[28px] bg-white/[0.06] border border-white/10 p-5 space-y-3">
          <div className="text-sm font-black flex items-center gap-2">
            <Link2 className="w-4 h-4" /> اتاق من
          </div>
          <div className="flex items-center justify-between gap-3 bg-black/40 rounded-2xl px-4 py-3 border border-white/10">
            <span className="font-mono text-lg tracking-[.3em] text-green-300 font-black" dir="ltr">
              {room}
            </span>
            <button onClick={() => onCopy(roomLink, 'لینک اتاق کپی شد ✓')} className="flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-2 text-xs transition-colors">
              <Copy className="w-3.5 h-3.5" /> کپی لینک
            </button>
          </div>
          <div className="flex items-center justify-between text-xs text-white/50">
            <span>شناسهٔ شما:</span>
            <button onClick={() => onCopy(profile.id, 'شناسه کپی شد ✓')} className="font-mono text-white/70 hover:text-white flex items-center gap-1" dir="ltr">
              {profile.id} <Copy className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white/10 border border-white/10 py-3">
      <div className="font-black text-lg">{value}</div>
      <div className="text-[10px] text-white/50 mt-0.5">{label}</div>
    </div>
  );
}

/* ───────── تنظیمات ───────── */
function SettingsView({
  settings,
  onChange,
  room,
  roomLink,
  status,
  broker,
  leaveConfirm,
  setLeaveConfirm,
  wipeConfirm,
  setWipeConfirm,
  onLeave,
  onWipe,
  onCopy,
}: {
  settings: Settings;
  onChange: (p: Partial<Settings>) => void;
  room: string;
  roomLink: string;
  status: BusStatus;
  broker: string;
  leaveConfirm: boolean;
  setLeaveConfirm: (b: boolean) => void;
  wipeConfirm: boolean;
  setWipeConfirm: (b: boolean) => void;
  onLeave: () => void;
  onWipe: () => void;
  onCopy: (t: string, m: string) => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-lg mx-auto space-y-5 pb-10">
        <Group title="پیام‌رسان">
          <ToggleRow label="صدای پیام جدید" desc="بوق کوتاه هنگام دریافت پیام" on={settings.sound} onChange={(v) => onChange({ sound: v })} accent={settings.accent} />
          <ToggleRow label="تیک خوانده شدن" desc="وقتی طرف پیام را دید، تیک آبی بخورد" on={settings.ticks} onChange={(v) => onChange({ ticks: v })} accent={settings.accent} />
          <ToggleRow label="ذخیرهٔ پیام‌ها روی این دستگاه" desc="تاریخچهٔ محلی بعد از باز کردن دوباره" on={settings.saveLocal} onChange={(v) => onChange({ saveLocal: v })} accent={settings.accent} last />
        </Group>

        <Group title="ظاهر">
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm">رنگ لهجه</div>
              <div className="text-[11px] text-white/45">حباب پیام‌های شما و دکمه‌ها</div>
            </div>
            <div className="flex gap-2">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onChange({ accent: c })}
                  className={`w-7 h-7 rounded-full transition-transform hover:scale-110 ${settings.accent === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#101014] scale-110' : ''}`}
                  style={{ background: c }}
                  title="رنگ لهجه"
                />
              ))}
            </div>
          </div>
        </Group>

        <Group title={`اتاق ${room}`}>
          <button onClick={() => onCopy(roomLink, 'لینک اتاق کپی شد ✓')} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm hover:bg-white/5 transition-colors">
            <Copy className="w-4 h-4 text-white/50" /> کپی لینک دعوت اتاق
          </button>
          <button onClick={() => onCopy(room, 'کد اتاق کپی شد ✓')} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm hover:bg-white/5 transition-colors">
            <QrCode className="w-4 h-4 text-white/50" /> کپی کد اتاق
          </button>
          <div className="px-4 py-3 flex items-center gap-3 text-sm border-t border-white/10">
            <Wifi className="w-4 h-4" style={{ color: status === 'online' ? '#34d399' : status === 'connecting' ? '#fbbf24' : '#f87171' }} />
            <span className="flex-1">وضعیت اتصال</span>
            <span className="text-xs text-white/50">
              {statusLabel(status)}
              {broker && ` • ${broker}`}
            </span>
          </div>
          {!leaveConfirm ? (
            <button onClick={() => setLeaveConfirm(true)} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm text-rose-300 hover:bg-rose-500/10 transition-colors border-t border-white/10">
              <LogOut className="w-4 h-4" /> خروج از اتاق
            </button>
          ) : (
            <div className="px-4 py-3.5 border-t border-white/10 bg-rose-500/10 space-y-2">
              <div className="text-sm text-rose-200">از اتاق {room} خارج شوید؟</div>
              <div className="flex gap-2">
                <button onClick={onLeave} className="flex-1 rounded-xl bg-rose-500 hover:bg-rose-400 py-2 text-sm font-black">
                  بله، خروج
                </button>
                <button onClick={() => setLeaveConfirm(false)} className="flex-1 rounded-xl bg-white/15 hover:bg-white/25 py-2 text-sm">
                  انصراف
                </button>
              </div>
            </div>
          )}
        </Group>

        <Group title="پاک‌سازی">
          {!wipeConfirm ? (
            <button onClick={() => setWipeConfirm(true)} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm text-rose-300 hover:bg-rose-500/10 transition-colors">
              <Trash2 className="w-4 h-4" /> پاک کردن تاریخچهٔ محلی این اتاق
            </button>
          ) : (
            <div className="px-4 py-3.5 bg-rose-500/10 space-y-2">
              <div className="text-sm text-rose-200">پیام‌های ذخیره‌شده روی این دستگاه پاک شود؟ (به شبکه کاری ندارد)</div>
              <div className="flex gap-2">
                <button onClick={onWipe} className="flex-1 rounded-xl bg-rose-500 hover:bg-rose-400 py-2 text-sm font-black">
                  بله، پاک شود
                </button>
                <button onClick={() => setWipeConfirm(false)} className="flex-1 rounded-xl bg-white/15 hover:bg-white/25 py-2 text-sm">
                  انصراف
                </button>
              </div>
            </div>
          )}
        </Group>

        <div className="text-center text-[11px] text-white/35 leading-6 px-6">
          پیام‌رسان جهانگیری — نسخهٔ ۱.۰
          <br />
          اتصال زنده از طریق MQTT عمومی • پیام‌ها با کد اتاق رمزنگاری‌نشده عبور می‌کنند؛ فقط اتاق‌هایی را با افراد مطمئن به اشتراک بگذارید.
          <br />
          <span className="inline-flex items-center gap-1 mt-1">
            <Check className="w-3 h-3 text-green-400" /> بدون ویس، بدون تبلیغ، رایگان
          </span>
        </div>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-black text-white/45 px-4 mb-1.5">{title}</div>
      <div className="rounded-[24px] bg-white/[0.06] border border-white/10 overflow-hidden divide-y divide-white/10">{children}</div>
    </div>
  );
}

function ToggleRow({ label, desc, on, onChange, accent, last }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void; accent: string; last?: boolean }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`w-full px-4 py-3.5 flex items-center gap-3 text-right hover:bg-white/5 transition-colors ${last ? '' : ''}`}
      role="switch"
      aria-checked={on}
    >
      <span className="flex-1 text-right">
        <span className="block text-sm">{label}</span>
        <span className="block text-[11px] text-white/45 mt-0.5">{desc}</span>
      </span>
      <span
        className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${on ? '' : 'bg-white/20'}`}
        style={on ? { background: accent } : undefined}
      >
        <span
          className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${on ? 'right-[26px]' : 'right-0.5'}`}
          style={{ transitionTimingFunction: 'cubic-bezier(.34,1.56,.64,1)' }}
        />
      </span>
    </button>
  );
}
