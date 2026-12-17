/** اجزای UI مشترک پنل‌ها — آکاردئون و سرصفحه */
import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface SectionProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}

/** بخش جمع‌شونده برای پنل‌های بلند — جلوگیری از شلوغی */
export function Section({ title, icon, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-lilac-100 bg-white overflow-hidden shadow-[0_1px_2px_rgba(20,18,26,.03)]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3.5 py-3 hover:bg-lilac-50 transition"
        aria-expanded={open}
      >
        <span className="text-xs font-black text-ink/75 flex items-center gap-1.5 min-w-0">
          {icon}
          <span className="truncate">{title}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-ink/40 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 pt-0.5 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}

/** سرصفحهٔ پنل در ستون کناری (عنوان + بستن) */
export function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 -mb-1">
      <p className="section-title !mb-0 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-lilac-500" />
        {title}
      </p>
      <button
        className="btn btn-ghost !p-1.5 !rounded-lg"
        onClick={onClose}
        title="بستن پنل"
        aria-label="بستن پنل"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
