/** پنل ترسیم — قلم آزاد و پاک‌کن */
import { Eraser, MousePointer2, PenLine } from 'lucide-react';
import { useStudio } from '../StudioPage';

const COLORS = [
  '#14121A',
  '#7C4EC2',
  '#FF5D8F',
  '#EF6461',
  '#FFD166',
  '#2EC4B6',
  '#457B9D',
  '#2D6A4F',
  '#FFFFFF',
];

export default function DrawPanel() {
  const { tool, setTool, penColor, setPenColor, penWidth, setPenWidth } = useStudio();

  return (
    <div className="space-y-4 animate-fade-in">
      <p className="section-title">ترسیم</p>

      <div className="grid grid-cols-3 gap-2">
        <button
          className={`btn ${tool === 'draw' ? 'btn-primary' : 'btn-soft'} !justify-center`}
          onClick={() => setTool('draw')}
        >
          <PenLine className="w-4 h-4" /> قلم
        </button>
        <button
          className={`btn ${tool === 'erase' ? 'btn-primary' : 'btn-soft'} !justify-center`}
          onClick={() => setTool('erase')}
        >
          <Eraser className="w-4 h-4" /> پاک‌کن
        </button>
        <button
          className={`btn ${tool === 'select' ? 'btn-primary' : 'btn-soft'} !justify-center`}
          onClick={() => setTool('select')}
        >
          <MousePointer2 className="w-4 h-4" /> انتخاب
        </button>
      </div>

      <div>
        <p className="section-title">رنگ قلم</p>
        <div className="flex flex-wrap gap-2 items-center">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => {
                setPenColor(c);
                setTool('draw');
              }}
              className={`w-9 h-9 rounded-xl border-2 transition hover:scale-110 ${
                penColor === c ? 'border-lilac-600 ring-2 ring-lilac-200 scale-110' : 'border-white shadow-soft'
              }`}
              style={{ background: c }}
              aria-label={`رنگ ${c}`}
            />
          ))}
          <label className="w-9 h-9 rounded-xl border-2 border-dashed border-lilac-300 flex items-center justify-center text-xs font-black text-lilac-600 cursor-pointer hover:bg-lilac-50">
            +
            <input
              type="color"
              className="sr-only"
              value={penColor}
              onChange={(e) => {
                setPenColor(e.target.value);
                setTool('draw');
              }}
            />
          </label>
        </div>
      </div>

      <div>
        <p className="section-title">ضخامت قلم: {penWidth} پیکسل</p>
        <input
          type="range"
          min={1}
          max={48}
          value={penWidth}
          onChange={(e) => setPenWidth(Number(e.target.value))}
          className="w-full accent-lilac-600"
        />
        <div className="mt-3 flex items-center justify-center h-16 rounded-xl bg-lilac-50">
          <div
            className="rounded-full"
            style={{
              width: Math.min(penWidth * 2, 90),
              height: Math.min(penWidth * 2, 90),
              background: penColor,
              boxShadow: '0 2px 8px rgba(20,18,26,.2)',
            }}
          />
        </div>
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        <b>پاک‌کن:</b> روی هر عنصر کلیک کنید تا حذف شود. برای پاک‌کردن خطوط ترسیم‌شده، Undo (Ctrl+Z) یا انتخاب و Delete را
        به‌کار ببرید.
      </p>
    </div>
  );
}
