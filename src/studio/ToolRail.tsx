/** ریل ابزار — نوار کناری (دسکتاپ) و نوار پایین (موبایل) */
import {
  Eraser,
  FileText,
  Hand,
  Image,
  Layers,
  LayoutTemplate,
  MousePointer2,
  PenLine,
  Presentation,
  Shapes,
  Sparkles,
  Type,
} from 'lucide-react';
import { useStudio } from './StudioPage';

export type PanelId =
  | 'text'
  | 'shapes'
  | 'draw'
  | 'clipart'
  | 'templates'
  | 'page'
  | 'smart'
  | 'layers'
  | null;

interface Props {
  mobile?: boolean;
}

export default function ToolRail({ mobile }: Props) {
  const { openPanel, setOpenPanel, tool, setTool } = useStudio();

  const togglePanel = (id: Exclude<PanelId, null>, openTool?: 'text' | 'draw') => {
    if (openPanel === id) {
      setOpenPanel(null);
      if (openTool) setTool('select');
    } else {
      setOpenPanel(id);
      if (openTool) setTool(openTool);
    }
  };

  const items: Array<{
    key: string;
    label: string;
    icon: typeof MousePointer2;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'select',
      label: 'انتخاب',
      icon: MousePointer2,
      active: tool === 'select' && !openPanel,
      onClick: () => {
        setTool('select');
        setOpenPanel(null);
      },
    },
    {
      key: 'text',
      label: 'متن',
      icon: Type,
      active: openPanel === 'text',
      onClick: () => togglePanel('text', 'text'),
    },
    {
      key: 'shapes',
      label: 'شکل‌ها',
      icon: Shapes,
      active: openPanel === 'shapes',
      onClick: () => togglePanel('shapes'),
    },
    {
      key: 'draw',
      label: 'ترسیم',
      icon: PenLine,
      active: openPanel === 'draw' || tool === 'draw',
      onClick: () => togglePanel('draw', 'draw'),
    },
    {
      key: 'erase',
      label: 'پاک‌کن',
      icon: Eraser,
      active: tool === 'erase',
      onClick: () => setTool(tool === 'erase' ? 'select' : 'erase'),
    },
    {
      key: 'pan',
      label: 'جابه‌جایی',
      icon: Hand,
      active: tool === 'pan',
      onClick: () => setTool(tool === 'pan' ? 'select' : 'pan'),
    },
    {
      key: 'clipart',
      label: 'تصاویر',
      icon: Image,
      active: openPanel === 'clipart',
      onClick: () => togglePanel('clipart'),
    },
    {
      key: 'templates',
      label: 'قالب‌ها',
      icon: LayoutTemplate,
      active: openPanel === 'templates',
      onClick: () => togglePanel('templates'),
    },
    {
      key: 'page',
      label: 'صفحه',
      icon: FileText,
      active: openPanel === 'page',
      onClick: () => togglePanel('page'),
    },
    {
      key: 'smart',
      label: 'هوشمند',
      icon: Sparkles,
      active: openPanel === 'smart',
      onClick: () => togglePanel('smart'),
    },
    {
      key: 'layers',
      label: 'لایه‌ها',
      icon: Layers,
      active: openPanel === 'layers',
      onClick: () => togglePanel('layers'),
    },
    {
      key: 'board',
      label: 'تخته',
      icon: Presentation,
      active: false,
      // بدون noopener تا نشست این تب به پنجرهٔ تخته منتقل شود (صفحهٔ داخلی و مورد اعتماد)
      onClick: () => window.open('takhteh.html', '_blank'),
    },
  ];

  const buttons = items.map(({ key, label, icon: Icon, active, onClick }) => (
    <button
      key={key}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rail-btn shrink-0 flex-col gap-1 !w-14 !h-14 ${active ? 'active' : ''}`}
    >
      <Icon className="w-5 h-5" />
      <span className="text-[9px] font-bold leading-none">{label}</span>
      {active && <span className="absolute -end-[14px] top-1/2 -translate-y-1/2 w-1 h-6 rounded-full bg-lilac-600" />}
    </button>
  ));

  if (mobile) return <>{buttons}</>;

  return (
    <nav className="hidden lg:flex flex-col items-center gap-1.5 py-3 px-2 w-[72px] shrink-0 bg-lilac-50/60 border-e border-lilac-100 z-20 overflow-y-auto scroll-thin">
      {buttons}
    </nav>
  );
}
