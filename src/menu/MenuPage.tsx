/**
 * JAHANGIRI STUDIO — منوی اصلی پس از ورود
 * سه بخش جدا و حرفه‌ای: نسخه کامپیوتر (استودیو)، نسخه گوشی (تخته) و ویرایش عکس‌ها
 */
import { useEffect, useState } from 'react';
import { ArrowLeft, Clapperboard, History, ImagePlus, LogOut, Monitor, PenTool, Send, Smartphone, Wrench } from 'lucide-react';

interface Props {
  onComputer: () => void;
  onEditor: () => void;
  onHistory: () => void;
  onVideo: () => void;
  onDesign: () => void;
  onMessenger: () => void;
  onServices: () => void;
  onLogout: () => void;
}

type CardKey = 'computer' | 'phone' | 'editor' | 'history' | 'video' | 'design' | 'messenger' | 'services';

interface CardDef {
  key: CardKey;
  title: string;
  desc: string;
  chips: string[];
  icon: typeof Monitor;
  iconClass: string;
  cta: string;
  ctaClass: string;
  glow: string;
  span?: string;
}

const CARDS: CardDef[] = [
  {
    key: 'computer',
    title: 'نسخه کامپیوتر',
    desc: 'استودیو طراحی کامل جهانگیری — ۲۷ قالب آموزشی، متن و شکل، نقشهٔ ذهنی، خروجی PDF و چاپ.',
    chips: ['۲۷ قالب آماده', 'خروجی PDF و چاپ', 'ذخیرهٔ خودکار پروژه'],
    icon: Monitor,
    iconClass: 'from-lilac-600 to-lilac-800',
    cta: 'ورود به نسخه کامپیوتر',
    ctaClass: 'text-lilac-700 group-hover:text-lilac-800',
    glow: 'rgba(168,85,247,.15)',
  },
  {
    key: 'phone',
    title: 'نسخه گوشی',
    desc: 'تختهٔ تعاملی لمسی — قلم و شکل‌ها، ساعت زنده، محور اعداد، شکلک‌ها و عکس از گالری.',
    chips: ['لمسی و روان', 'ساعت زنده', 'بدون نصب'],
    icon: Smartphone,
    iconClass: 'from-[#2EC4B6] to-[#158078]',
    cta: 'ورود به نسخه گوشی',
    ctaClass: 'text-teal-700 group-hover:text-teal-800',
    glow: 'rgba(46,196,182,.15)',
  },
  {
    key: 'editor',
    title: 'ویرایش عکس‌ها',
    desc: 'حذف پس‌زمینه با هوش مصنوعی، برش و چرخش، رنگ و فشرده‌سازی — یکی برای گوشی و کامپیوتر.',
    chips: ['حذف پس‌زمینه', 'برش و رنگ', 'خروجی چندفرمت'],
    icon: ImagePlus,
    iconClass: 'from-amber-400 to-orange-500',
    cta: 'باز کردن ویرایشگر',
    ctaClass: 'text-amber-700 group-hover:text-amber-800',
    glow: 'rgba(245,158,11,.16)',
  },
  {
    key: 'history',
    title: 'تاریخچه‌ها',
    desc: 'هر کاری که انجام دادی همین‌جاست — ادامه و ویرایش، دانلود و اشتراک، حذف دانه‌ای یا کل.',
    chips: ['ادامه و ویرایش', 'دانلود و اشتراک', 'حذف دانه‌ای و کل'],
    icon: History,
    iconClass: 'from-sky-400 to-blue-600',
    cta: 'باز کردن تاریخچه‌ها',
    ctaClass: 'text-sky-700 group-hover:text-sky-800',
    glow: 'rgba(56,189,248,.16)',
  },
  {
    key: 'video',
    title: 'ادیت ویدیو',
    desc: 'برش، متن متحرک و موشن گرافیک، جلوه‌های رنگی، کنترل صدا و خروجی با کیفیت‌های مختلف.',
    chips: ['متن متحرک', 'عمودی و افقی', 'خروجی حرفه‌ای'],
    icon: Clapperboard,
    iconClass: 'from-fuchsia-500 to-purple-600',
    cta: 'باز کردن ادیت ویدیو',
    ctaClass: 'text-fuchsia-700 group-hover:text-fuchsia-800',
    glow: 'rgba(217,70,239,.16)',
  },
  {
    key: 'design',
    title: 'کانوا نسخهٔ ایرانی',
    desc: 'طراحی پست و استوری و بنر با قالب‌های آماده، متن و شکل و تصویر، پس‌زمینه‌های زیبا و خروجی PNG و JPG.',
    chips: ['قالب آماده', 'متن و شکل', 'خروجی PNG'],
    icon: PenTool,
    iconClass: 'from-orange-400 to-rose-500',
    cta: 'شروع طراحی',
    ctaClass: 'text-orange-700 group-hover:text-orange-800',
    glow: 'rgba(249,115,22,.16)',
  },
  {
    key: 'messenger',
    title: 'پیام‌رسان',
    desc: 'چت واقعی و زنده با کد و لینک اتاق، استیکر، نظرسنجی، ری‌اکشن، تیک خوانده و ویرایش پیام.',
    chips: ['چت واقعی', 'استیکر و نظرسنجی', 'تیک خوانده'],
    icon: Send,
    iconClass: 'from-green-400 to-emerald-600',
    cta: 'شروع گفتگو',
    ctaClass: 'text-green-700 group-hover:text-green-800',
    glow: 'rgba(16,185,129,.16)',
  },
  {
    key: 'services',
    title: 'خدمات',
    desc: 'ماشین‌حساب دقیق بدون خطای اعشار، یادداشت ذخیره‌شده، لینک‌های اداری با سرچ و کد منطقهٔ همهٔ شهرها — برای گوشی و کامپیوتر.',
    chips: ['ماشین‌حساب دقیق', 'لینک‌های اداری', 'کد منطقهٔ شهرها'],
    icon: Wrench,
    iconClass: 'from-cyan-300 to-sky-600',
    cta: 'باز کردن خدمات',
    ctaClass: 'text-cyan-700 group-hover:text-cyan-800',
    glow: 'rgba(34,211,238,.16)',
  },
];

export default function MenuPage({ onComputer, onEditor, onHistory, onVideo, onDesign, onMessenger, onServices, onLogout }: Props) {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0); // ورود از صفحهٔ رمز: اسکرول قبلی حفظ نشود
    const coarse = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(coarse.matches);
    update();
    coarse.addEventListener('change', update);
    return () => coarse.removeEventListener('change', update);
  }, []);

  const handle = (key: CardKey) => {
    if (key === 'computer') onComputer();
    else if (key === 'editor') onEditor();
    else if (key === 'history') onHistory();
    else if (key === 'video') onVideo();
    else if (key === 'design') onDesign();
    else if (key === 'messenger') onMessenger();
    else if (key === 'services') onServices();
    else window.location.href = 'takhteh.html';
  };

  const trackGlow = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-ink flex flex-col items-center justify-center px-4 py-12">
      {/* پس‌زمینه: نورهای متحرک + بافت نقطه‌ای ملایم */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 opacity-[0.14] bg-[radial-gradient(rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:26px_26px]" />
        <div className="orb-drift absolute -top-36 -right-28 w-[26rem] h-[26rem] rounded-full bg-lilac-600/30 blur-3xl" style={{ animationDelay: '0s' }} />
        <div className="orb-drift absolute -bottom-44 -left-24 w-[30rem] h-[30rem] rounded-full bg-lilac-500/20 blur-3xl" style={{ animationDelay: '-7s' }} />
        <div className="orb-drift absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-[#EF6461]/10 blur-3xl" style={{ animationDelay: '-13s' }} />
        <div className="orb-drift absolute -top-16 left-16 w-64 h-64 rounded-full bg-fuchsia-500/15 blur-3xl" style={{ animationDelay: '-4s' }} />
      </div>

      <div className="relative w-full max-w-5xl animate-fade-in">
        {/* سربرگ برند */}
        <div className="flex flex-col items-center text-center mb-9 sm:mb-11">
          <div className="float-soft p-[2px] rounded-[18px] bg-gradient-to-br from-lilac-400 via-fuchsia-400 to-teal-300 shadow-[0_0_48px_-12px_rgba(168,85,247,.75)]">
            <div className="w-16 h-16 rounded-[16px] bg-gradient-to-br from-lilac-500 to-lilac-700 text-white flex items-center justify-center font-black font-display text-3xl">
              J
            </div>
          </div>
          <h1 className="mt-5 font-display text-4xl sm:text-5xl tracking-wide bg-gradient-to-b from-white via-white to-lilac-200/60 bg-clip-text text-transparent drop-shadow-[0_2px_18px_rgba(168,85,247,.35)]">
            JAHANGIRI STUDIO
          </h1>
          <p className="mt-2.5 text-lilac-200/90 font-bold text-sm sm:text-base">استودیو جهانگیری — نسخهٔ مناسب دستگاهت را انتخاب کن</p>
        </div>

        {/* سه کارت — کامپیوتر اول (راست در فارسی، بالا در موبایل) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {CARDS.map((c, i) => {
            const Icon = c.icon;
            const recommended = c.key === 'computer' ? !isTouch : c.key === 'phone' ? isTouch : false;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => handle(c.key)}
                onPointerMove={trackGlow}
                style={{ animationDelay: `${i * 90}ms` }}
                className={`group relative text-right bg-white rounded-3xl p-4 sm:p-5 shadow-soft transition-all duration-200 hover:-translate-y-2 hover:shadow-pop focus:outline-none focus:ring-4 focus:ring-lilac-400/60 active:translate-y-0 active:scale-[.985] animate-slide-up overflow-hidden cursor-pointer ${c.span ?? ''}`}
              >
                {/* درخشش دنبال‌کنندهٔ نشانگر */}
                <span
                  className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `radial-gradient(380px circle at var(--mx,50%) var(--my,50%), ${c.glow}, transparent 65%)` }}
                  aria-hidden
                />

                {recommended && (
                  <span className="absolute top-4 left-4 z-10 text-[10px] font-black bg-emerald-100 text-emerald-700 rounded-full px-2.5 py-1 ring-1 ring-emerald-200">
                    پیشنهاد این دستگاه
                  </span>
                )}

                <span
                  className={`inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br ${c.iconClass} text-white items-center justify-center shadow-[0_14px_30px_-12px_rgba(0,0,0,.55)] transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className="w-7 h-7" strokeWidth={2.2} />
                </span>

                <h2 className="mt-4 font-display text-2xl text-ink">{c.title}</h2>
                <p className="mt-1.5 text-sm leading-7 text-ink/60">{c.desc}</p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {c.chips.map((chip) => (
                    <span key={chip} className="text-[11px] font-bold bg-lilac-50 text-lilac-700 rounded-full px-2.5 py-1">
                      {chip}
                    </span>
                  ))}
                </div>

                <span className="mt-5 flex items-center justify-between border-t border-lilac-100 pt-4">
                  <span className={`text-sm font-black transition-all ${c.ctaClass}`}>{c.cta}</span>
                  <span
                    className={`inline-flex w-9 h-9 rounded-xl bg-lilac-50 text-lilac-700 items-center justify-center transition-all duration-200 group-hover:-translate-x-1 ${
                      c.key === 'phone' ? 'bg-teal-50 text-teal-700' : c.key === 'editor' ? 'bg-amber-50 text-amber-700' : c.key === 'video' ? 'bg-fuchsia-50 text-fuchsia-700' : c.key === 'design' ? 'bg-orange-50 text-orange-700' : c.key === 'messenger' ? 'bg-green-50 text-green-700' : ''
                    }`}
                  >
                    <ArrowLeft className="w-4.5 h-4.5" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* پاورقی */}
        <div className="mt-9 flex items-center justify-center animate-fade-in" style={{ animationDelay: '300ms' }}>
          <button type="button" onClick={onLogout} className="btn btn-ghost !text-white/55 hover:!text-white hover:bg-white/10">
            <LogOut className="w-4 h-4" />
            خروج از حساب
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-white/30 select-none">JAHANGIRI STUDIO © ۱۴۰۵ — جهانگیری</p>
      </div>
    </div>
  );
}
