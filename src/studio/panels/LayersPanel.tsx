/** پنل لایه‌ها — نمایش، انتخاب، ترتیب، قفل، نمایش/مخفی و حذف */
import { useMemo } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { fabric } from 'fabric';
import { isLocked, layerList, reorderActive, setLocked, typeLabel } from '../canvas/canvasUtils';
import { useStudio } from '../StudioPage';

const iconFor = (o: fabric.Object) => {
  const t = (o.type ?? '').toLowerCase();
  if (t.includes('text')) return 'T';
  if (t === 'rect') return '▭';
  if (t === 'circle') return '◯';
  if (t === 'ellipse') return '⬭';
  if (t === 'line') return '─';
  if (t === 'group') return '▣';
  if (t === 'image') return '🖼';
  if (t === 'path' || t === 'polygon' || t === 'triangle') return '✦';
  return '•';
};

/** شناسهٔ پایدار هر لایه برای کلید React */
const idOf = (o: fabric.Object): string => {
  const rec = o as unknown as { __msid?: string };
  if (!rec.__msid) rec.__msid = `l_${Math.random().toString(36).slice(2, 9)}`;
  return rec.__msid;
};

export default function LayersPanel() {
  const { canvas, canvasVersion, commit, refreshSelection, notify } = useStudio();

  const layers = useMemo(() => {
    if (!canvas) return [];
    void canvasVersion;
    return layerList(canvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, canvasVersion]);

  if (!canvas) return null;

  const select = (o: fabric.Object) => {
    canvas.discardActiveObject();
    if (o.selectable !== false) {
      canvas.setActiveObject(o);
    }
    canvas.requestRenderAll();
    refreshSelection();
  };

  const toggleVisible = (o: fabric.Object) => {
    o.set('visible', o.visible === false);
    canvas.requestRenderAll();
    commit();
    refreshSelection();
  };

  const toggleLock = (o: fabric.Object) => {
    setLocked(canvas, o, !isLocked(o));
    commit();
    refreshSelection();
  };

  const move = (o: fabric.Object, dir: 'up' | 'down') => {
    if (dir === 'up') canvas.bringForward(o);
    else canvas.sendBackwards(o);
    canvas.requestRenderAll();
    commit();
    refreshSelection();
  };

  const remove = (o: fabric.Object) => {
    canvas.remove(o);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    commit();
    refreshSelection();
    notify('لایه حذف شد');
  };

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="section-title !mb-0">لایه‌ها ({layers.length})</p>
        <span className="text-[10px] text-ink/40">بالایی در بالای فهرست</span>
      </div>

      {layers.length === 0 && (
        <p className="text-xs text-ink/45 bg-lilac-50 rounded-xl p-4 leading-6">
          هنوز عنصری در صفحه نیست. از پنل‌های متن، شکل‌ها یا قالب‌ها شروع کنید.
        </p>
      )}

      <div className="space-y-1.5">
        {layers.map((o, i) => {
          const locked = isLocked(o);
          const active = canvas.getActiveObjects().includes(o);
          return (
            <div
              key={idOf(o)}
              onClick={() => select(o)}
              className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-2 cursor-pointer transition border ${
                active ? 'bg-lilac-100 border-lilac-400' : 'bg-white border-lilac-100 hover:border-lilac-200'
              }`}
            >
              <span className="w-6 h-6 rounded-md bg-lilac-50 text-lilac-700 flex items-center justify-center text-xs shrink-0">
                {iconFor(o)}
              </span>
              <span className="flex-1 min-w-0 text-[11px] font-bold truncate" title={typeLabel(o)}>
                {typeLabel(o)}
                {o.visible === false && <span className="text-amber-600"> (مخفی)</span>}
              </span>

              <button
                className="p-1 rounded-md hover:bg-white text-ink/45 hover:text-ink"
                title={o.visible === false ? 'نمایش' : 'مخفی‌کردن'}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleVisible(o);
                }}
              >
                {o.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                className="p-1 rounded-md hover:bg-white text-ink/45 hover:text-ink"
                title={locked ? 'بازکردن قفل' : 'قفل'}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLock(o);
                }}
              >
                {locked ? <Lock className="w-3.5 h-3.5 text-red-500" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
              <button
                className="p-1 rounded-md hover:bg-white text-ink/45 hover:text-ink disabled:opacity-25"
                title="بالا"
                disabled={i === 0}
                onClick={(e) => {
                  e.stopPropagation();
                  move(o, 'up');
                }}
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                className="p-1 rounded-md hover:bg-white text-ink/45 hover:text-ink disabled:opacity-25"
                title="پایین"
                disabled={i === layers.length - 1}
                onClick={(e) => {
                  e.stopPropagation();
                  move(o, 'down');
                }}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button
                className="p-1 rounded-md hover:bg-red-50 text-ink/40 hover:text-red-600"
                title="حذف"
                onClick={(e) => {
                  e.stopPropagation();
                  remove(o);
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
