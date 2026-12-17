/**
 * JAHANGIRI STUDIO — منوی اصلی پس از ورود
 * دو نسخهٔ جدا و حرفه‌ای: نسخه کامپیوتر (استودیو) و نسخه گوشی (تختهٔ تعاملی)
 */
import { useEffect, useState } from 'react';
import { ArrowLeft, LogOut, Monitor, Smartphone } from 'lucide-react';

interface Props {
  onComputer: () => void;
  onLogout: () => void;
}

interface CardDef {
  key: 'computer' | 'phone';
  title: string;
  desc: string;
  chips: string[];
  icon: typeof Monitor;
  iconClass: string;
  cta: string;
  ctaClass: string;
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
  },
];

export default function MenuPage({ onComputer, onLogout }: Props) {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0); // ورود از صفحهٔ رمز: اسکرول قبلی حفظ نشود
    const coarse = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(coarse.matches);
    update();
    coarse.addEventListener('change', update);
    return () => coarse.removeEventListener('change', update);
  }, []);

  const handle = (key: 'computer' | 'phone') => {
    if (key === 'computer') onComputer();
    else window.location.href = 'takhteh.html';
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-ink flex flex-col items-center justify-center px-4 py-10">
      {/* پس‌زمینه: نورهای بنفش + بافت نقطه‌ای ملایم */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 opacity-[0.16] bg-[radial-gradient(rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="absolute -top-36 -right-28 w-[26rem] h-[26rem] rounded-full bg-lilac-600/30 blur-3xl" />
        <div className="absolute -bottom-44 -left-24 w-[30rem] h-[30rem] rounded-full bg-lilac-500/20 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-[#EF6461]/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-3xl animate-fade-in">
        {/* سربرگ برند */}
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-lilac-500 to-lilac-700 text-white flex items-center justify-center font-black font-display text-3xl shadow-pop">
            J
          </div>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl text-white tracking-wide">JAHANGIRI STUDIO</h1>
          <p className="mt-2 text-lilac-200 font-bold text-sm sm:text-base">استودیو جهانگیری — نسخهٔ مناسب دستگاهت را انتخاب کن</p>
        </div>

        {/* دو کارت جدا — کامپیوتر اول (راست در فارسی، بالا در موبایل) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {CARDS.map((c, i) => {
            const Icon = c.icon;
            const recommended = c.key === 'computer' ? !isTouch : isTouch;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => handle(c.key)}
                style={{ animationDelay: `${i * 70}ms` }}
                className="group relative text-right bg-white rounded-3xl p-5 sm:p-6 shadow-pop transition-all duration-200 hover:-translate-y-1.5 focus:outline-none focus:ring-4 focus:ring-lilac-400/60 animate-slide-up cursor-pointer"
              >
                {recommended && (
                  <span className="absolute top-4 left-4 text-[10px] font-black bg-emerald-100 text-emerald-700 rounded-full px-2.5 py-1 ring-1 ring-emerald-200">
                    پیشنهاد این دستگاه
                  </span>
                )}

                <span className={`inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br ${c.iconClass} text-white items-center justify-center shadow-soft`}>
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
                  <span className={`inline-flex w-9 h-9 rounded-xl bg-lilac-50 text-lilac-700 items-center justify-center transition-all duration-200 group-hover:-translate-x-1 ${c.key === 'phone' ? 'bg-teal-50 text-teal-700' : ''}`}>
                    <ArrowLeft className="w-4.5 h-4.5" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* پاورقی */}
        <div className="mt-8 flex items-center justify-center animate-fade-in" style={{ animationDelay: '160ms' }}>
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
