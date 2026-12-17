/** پنل شکل‌ها — مربع، دایره، فلش، قلب، ستاره، گل، برگ و قاب‌ها */
import { fabric } from 'fabric';
import { useStudio } from '../StudioPage';
import {
  makeArrow,
  makeCircle,
  makeEllipse,
  makeFlower,
  makeFrame,
  makeHeart,
  makeLeaf,
  makePolygon,
  makeRect,
  makeRoundRect,
  makeStar,
} from '../../lib/shapes';
import { generateFrame, FRAME_STYLES } from '../../lib/smart';

export default function ShapesPanel() {
  const { canvas, page, commit, refreshSelection, setTool } = useStudio();

  const place = (obj: fabric.Object): fabric.Object => {
    if (!canvas) return obj;
    const cx = canvas.getWidth() / 2;
    const cy = canvas.getHeight() / 2;
    if (obj.left === 100 && obj.top === 100) {
      obj.set({ left: cx, top: cy, originX: 'center', originY: 'center' });
    }
    obj.set({
      borderColor: '#9B6FD8',
      cornerColor: '#7C4EC2',
      cornerStyle: 'circle',
      transparentCorners: false,
    });
    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    setTool('select');
    commit();
    refreshSelection();
    return obj;
  };

  const btn = 'card p-3 text-center hover:border-lilac-300 hover:shadow-pop transition text-xs font-bold';

  const items: Array<[string, () => fabric.Object]> = [
    ['مربع', () => makeRect({ fill: '#7C4EC2' })],
    ['مستطیل گرد', () => makeRoundRect({ fill: '#9B6FD8' })],
    ['دایره', () => makeCircle({ fill: '#FF5D8F' })],
    ['بیضی', () => makeEllipse({ fill: '#5DDEFC' })],
    ['مثلث', () => makePolygon(3, { fill: '#FFD166' })],
    ['پنج‌ضلعی', () => makePolygon(5, { fill: '#2EC4B6' })],
    ['شش‌ضلعی', () => makePolygon(6, { fill: '#EF6461' })],
    ['خط', () => makeLineObj()],
    ['فلش راست', () => makeArrow({ dir: 'right', fill: '#432A6B' })],
    ['فلش پایین', () => makeArrow({ dir: 'down', fill: '#432A6B' })],
    ['قلب', () => makeHeart({})],
    ['ستاره', () => makeStar(5, { fill: '#FFD166' })],
    ['گل', () => makeFlower({})],
    ['برگ', () => makeLeaf({})],
  ];

  function makeLineObj(): fabric.Line {
    return new fabric.Line([0, 0, 220, 0], {
      stroke: '#14121A',
      strokeWidth: 4,
      strokeLineCap: 'round',
      name: 'line',
    });
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <p className="section-title">شکل‌های پایه</p>
      <div className="grid grid-cols-3 gap-2">
        {items.map(([label, factory]) => (
          <button key={label} className={btn} onClick={() => place(factory())}>
            {label}
          </button>
        ))}
      </div>

      <div>
        <p className="section-title">قاب‌های تزئینی</p>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['double', 'قاب دو خطی'],
              ['classic', 'قاب کلاسیک'],
              ['kids', 'قاب کودکانه'],
              ['minimal', 'قاب مینیمال'],
            ] as const
          ).map(([style, label]) => (
            <button
              key={style}
              className={btn}
              onClick={() => {
                if (!canvas) return;
                place(makeFrame(page.width, page.height, style, { inset: 30 }).set({
                  left: 0,
                  top: 0,
                  originX: 'left',
                  originY: 'top',
                }) as fabric.Object);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="section-title">تولید خودکار قاب</p>
        <div className="grid grid-cols-2 gap-2">
          {FRAME_STYLES.map((s) => (
            <button
              key={s.id}
              className={`${btn} hover:!border-lilac-400`}
              onClick={() => {
                if (!canvas) return;
                generateFrame(canvas, s.id);
                commit();
                refreshSelection();
              }}
            >
              ✨ {s.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        پس از افزودن شیء، با دستگیره‌های گوشه اندازه و با دایرهٔ بالای آن چرخش را تنظیم کنید.
      </p>
    </div>
  );
}
