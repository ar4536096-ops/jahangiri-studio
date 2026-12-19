import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Lock, LogIn, ShieldCheck, Sparkles } from 'lucide-react';
import { login, lockRemainingMs } from '../lib/auth';

interface Props {
  onLogin: () => void;
}

/** صفحهٔ ورود اختصاصی JAHANGIRI STUDIO */
export default function LoginPage({ onLogin }: Props) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [lockLeft, setLockLeft] = useState(() => lockRemainingMs());

  useEffect(() => {
    if (lockLeft <= 0) return;
    const t = setInterval(() => {
      const ms = lockRemainingMs();
      setLockLeft(ms);
      if (ms <= 0) setError('');
    }, 500);
    return () => clearInterval(t);
  }, [lockLeft]);

  const locked = lockLeft > 0;
  const lockSec = Math.ceil(lockLeft / 1000);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || locked) return;
    setBusy(true);
    setError('');
    try {
      const res = await login(password);
      if (res.ok) {
        setPassword('');
        onLogin();
      } else {
        setError(res.error ?? 'خطا در ورود.');
        setPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  const features = useMemo(
    () => [
      'ویرایشگر حرفه‌ای متن، شکل و ترسیم آزاد',
      '۲۷ قالب آموزشی و گرافیکی قابل ویرایش',
      'خروجی PDF و PNG با کیفیت چاپ',
      'ذخیرهٔ خودکار و مدیریت پروژه‌ها',
    ],
    [],
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-ink">
      {/* برند / پنل تزئینی */}
      <div className="relative lg:w-[46%] overflow-hidden bg-gradient-to-br from-lilac-800 via-lilac-600 to-lilac-400 text-white px-8 py-12 lg:px-14 lg:py-16 flex flex-col justify-between">
        <div className="orb absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/15 blur-2xl" />
        <div className="orb absolute bottom-10 right-0 w-64 h-64 rounded-full bg-lilac-300/40 blur-2xl" style={{ animationDelay: '3s' }} />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/95 text-lilac-700 flex items-center justify-center font-black text-xl shadow-pop font-display">
              J
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight font-display">JAHANGIRI STUDIO</h1>
              <p className="text-white/80 text-sm">استودیو جهانگیری</p>
            </div>
          </div>

          <div className="mt-10 lg:mt-14 max-w-md">
            <p className="text-xl lg:text-2xl font-bold leading-relaxed">
              کاربرگ، پوستر، قاب و برگه‌های آموزشی را حرفه‌ای طراحی کنید — با کیفیت چاپ و بدون نیاز به نرم‌افزار.
            </p>
            <ul className="mt-7 space-y-3">
              {features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-white/90 bg-white/10 rounded-xl px-3.5 py-2.5 backdrop-blur-sm">
                  <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-lilac-200" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="relative text-xs text-white/60 mt-10">نسخهٔ ۱.۰ — طراحی‌شده برای معلمان، دانش‌آموزان و طراحان</p>
      </div>

      {/* فرم ورود */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-[#14121A]">
        <div className="w-full max-w-[400px] animate-slide-up">
          <div className="card p-7 sm:p-9">
            <div className="w-14 h-14 rounded-2xl bg-lilac-100 text-lilac-700 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="mt-5 text-center text-xl font-black">ورود به استودیو</h2>
            <p className="mt-1.5 text-center text-sm text-ink/50">برای ادامه، رمز اختصاصی را وارد کنید</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              <div>
                <label className="label" htmlFor="ms-pass">
                  رمز ورود
                </label>
                <div className="relative">
                  <input
                    id="ms-pass"
                    type={show ? 'text' : 'password'}
                    inputMode="numeric"
                    autoComplete="current-password"
                    className="input pe-11 text-center tracking-[0.35em] text-lg font-bold"
                    placeholder="••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={locked || busy}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute inset-y-0 start-1 my-auto ms-1 w-9 h-9 flex items-center justify-center rounded-lg text-ink/45 hover:text-lilac-700 hover:bg-lilac-100"
                    aria-label="نمایش رمز"
                  >
                    {show ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3.5 py-2.5 animate-fade-in" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary w-full py-3"
                disabled={busy || locked || !password}
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> در حال بررسی…
                  </>
                ) : locked ? (
                  `مسدود تا ${lockSec} ثانیه`
                ) : (
                  <>
                    <LogIn className="w-4 h-4" /> ورود به JAHANGIRI STUDIO
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-start gap-2 text-xs text-ink/45 bg-lilac-50 rounded-xl px-3.5 py-3">
              <ShieldCheck className="w-4 h-4 mt-px shrink-0 text-lilac-600" />
              <span>
                ورود مدیریت‌شده است؛ پس از ۵ تلاش ناموفق، ورود موقتاً مسدود می‌شود. برای امنیت بیشتر، در هر بار
                باز کردن یا تازه‌سازی سایت دوباره رمز لازم است.
              </span>
            </div>
          </div>

          <a
            href="takhteh.html"
            target="_blank"
            rel="noopener"
            className="mt-4 mx-auto flex items-center justify-center gap-2 text-sm font-bold text-white/65 hover:text-white transition"
          >
            🧰 باز کردن تختهٔ تعاملی ↗
          </a>

          <p className="mt-3 text-center text-xs text-white/40 select-none">
            JAHANGIRI STUDIO © ۱۴۰۵ — تمام حقوق محفوظ است
          </p>
        </div>
      </div>
    </div>
  );
}
