/** پنل شکل‌ها — مربع، دایره، فلش، قلب، ستاره، گل، برگ و قاب‌ها */
import { useState } from 'react';
import { fabric } from 'fabric';
import { Clock, Table2 } from 'lucide-react';
import { useStudio } from '../StudioPage';
import {
  makeArrow,
  makeCircle,
  makeClock,
  makeEllipse,
  makeFlower,
  makeFrame,
  makeHeart,
  makeLeaf,
  makePlaceValueTable,
  makePolygon,
  makeRect,
  makeRoundRect,
  makeStar,
  PLACE_SETS,
} from '../../lib/shapes';
import { generateFrame, FRAME_STYLES } from '../../lib/smart';

export default function ShapesPanel() {
  const { canvas, page, commit, refreshSelection, setTool } = useStudio();
  const [clockHour, setClockHour] = useState(3);
  const [clockMinute, setClockMinute] = useState(0);

  const place = (obj: fabric.Object): fabric.Object => {
    if (!canvas) return obj;
    const cx = canvas.getWidth() / 2;
    const cy = canvas.getHeight() / 2;
    const needsCenter = (obj.left === 100 && obj.top === 100) || obj.name === 'clock';
    if (needsCenter) {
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

      <div>
        <p className="flex items-center gap-1.5 section-title">
          <Clock className="w-3.5 h-3.5" /> ساعت آموزشی
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            className={btn}
            onClick={() => place(makeClock({ size: 210, hour: 3, minute: 0 }))}
          >
            ⏰ ساعت (۳:۰۰)
          </button>
          <button className={btn} onClick={() => place(makeClock({ size: 210, hour: 7, minute: 35 }))}>
            ⏰ ساعت (۷:۳۵)
          </button>
        </div>
        <div className="mt-2 card p-3 space-y-2.5">
          <p className="text-[10px] font-black text-ink/55">ساخت ساعت با زمان دلخواه</p>
          <div className="flex items-center gap-2">
            <label className="flex-1">
              <span className="text-[10px] text-ink/45">ساعت (۰–۱۲)</span>
              <input
                type="number"
                min={0}
                max={12}
                value={clockHour}
                onChange={(e) => setClockHour(Math.max(0, Math.min(12, Number(e.target.value))))}
                className="input !py-1.5 text-center text-sm mt-0.5"
              />
            </label>
            <label className="flex-1">
              <span className="text-[10px] text-ink/45">دقیقه (۰–۵۹)</span>
              <input
                type="number"
                min={0}
                max={59}
                value={clockMinute}
                onChange={(e) => setClockMinute(Math.max(0, Math.min(59, Number(e.target.value))))}
                className="input !py-1.5 text-center text-sm mt-0.5"
              />
            </label>
            <button
              className="btn btn-primary !py-2.5 text-xs self-end"
              onClick={() => place(makeClock({ size: 210, hour: clockHour, minute: clockMinute }))}
            >
              ساخت ساعت
            </button>
          </div>
          <p className="text-[10px] text-ink/40 leading-5">
            عقربه‌ها دقیقاً روی همان زمان تنظیم می‌شوند؛ برای تغییر دستی عقربه‌ها، ساعت را انتخاب و «جداسازی» بزنید.
          </p>
        </div>
      </div>

      <div>
        <p className="flex items-center gap-1.5 section-title">
          <Table2 className="w-3.5 h-3.5" /> جدول دهگان، صدگان و هزارگان
        </p>
        <div className="grid grid-cols-1 gap-2">
          {PLACE_SETS.map((s) => (
            <button
              key={s.id}
              className={btn}
              onClick={() => {
                if (!canvas) return;
                const g = makePlaceValueTable({
                  columns: s.columns,
                  rows: 2,
                  left: canvas.getWidth() / 2,
                  top: canvas.getHeight() / 2,
                  name: 'place-value-table',
                });
                g.set({ originX: 'center', originY: 'center' });
                place(g);
              }}
            >
              {s.label}
            </button>
          ))}
          <button
            className={`${btn} hover:!border-lilac-400`}
            onClick={() => {
              if (!canvas) return;
              const g = makePlaceValueTable({
                columns: ['هزارگان', 'صدگان', 'دهگان', 'یکان'],
                rows: 3,
                example: ['۳', '۴', '۵', '۷'],
                left: canvas.getWidth() / 2,
                top: canvas.getHeight() / 2,
                name: 'place-value-table',
              });
              g.set({ originX: 'center', originY: 'center' });
              place(g);
            }}
          >
            جدول نمونهٔ پرشده (۳۴۵۷)
          </button>
        </div>
        <p className="text-[10px] text-ink/40 leading-5 mt-2">
          ستون یکان همیشه در سمت راست است؛ برای نوشتن داخل خانه‌ها، جدول را «جداسازی» کنید.
        </p>
      </div>

      <p className="text-xs text-ink/45 leading-6 bg-lilac-50 rounded-xl p-3">
        پس از افزودن شیء، با دستگیره‌های گوشه اندازه و با دایرهٔ بالای آن چرخش را تنظیم کنید.
      </p>
    </div>
  );
}
