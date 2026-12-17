/**
 * عملیات واقعی روی عناصر بوم: تکثیر، حذف، گروه، لایه، قفل، تراز
 */
import { fabric } from 'fabric';
import { SERIALIZE_PROPS } from '../../lib/history';

export function deleteActive(canvas: fabric.Canvas): number {
  const actives = canvas.getActiveObjects();
  if (!actives.length) return 0;
  canvas.discardActiveObject();
  actives.forEach((o) => canvas.remove(o));
  canvas.requestRenderAll();
  return actives.length;
}

export function duplicateActive(canvas: fabric.Canvas, offset = 26, onDone?: () => void): void {
  const actives = canvas.getActiveObjects();
  if (!actives.length) return;
  const clones: fabric.Object[] = [];
  actives.forEach((o) => {
    o.clone((cloned: fabric.Object) => {
      cloned.set({
        left: (o.left ?? 0) + offset,
        top: (o.top ?? 0) + offset,
        evented: true,
        name: o.name ? `${o.name}-copy` : undefined,
      });
      canvas.add(cloned);
      clones.push(cloned);
      if (clones.length === actives.length) {
        canvas.discardActiveObject();
        if (clones.length === 1) canvas.setActiveObject(clones[0]);
        else canvas.setActiveObject(new fabric.ActiveSelection(clones, { canvas }));
        canvas.requestRenderAll();
        onDone?.();
      }
    }, SERIALIZE_PROPS);
  });
}

export function groupActive(canvas: fabric.Canvas): fabric.Object | null {
  const active = canvas.getActiveObject();
  if (!active || active.type !== 'activeSelection') return null;
  const sel = active as fabric.ActiveSelection;
  const group = sel.toGroup();
  group.set({ name: 'group', borderColor: '#9B6FD8', cornerColor: '#7C4EC2' });
  canvas.requestRenderAll();
  return group;
}

export function ungroupActive(canvas: fabric.Canvas): fabric.Object | null {
  const active = canvas.getActiveObject();
  if (!active || active.type !== 'group') return null;
  const g = active as fabric.Group;
  const sel = g.toActiveSelection();
  canvas.requestRenderAll();
  return sel;
}

export type Order = 'front' | 'forward' | 'backward' | 'back';

export function reorderActive(canvas: fabric.Canvas, order: Order): void {
  const actives = canvas.getActiveObjects();
  actives.forEach((o) => {
    switch (order) {
      case 'front':
        canvas.bringToFront(o);
        break;
      case 'forward':
        canvas.bringForward(o);
        break;
      case 'backward':
        canvas.sendBackwards(o);
        break;
      case 'back':
        canvas.sendToBack(o);
        break;
    }
  });
  canvas.requestRenderAll();
}

export function isLocked(o: fabric.Object): boolean {
  return o.lockMovementX === true;
}

export function setLocked(canvas: fabric.Canvas, o: fabric.Object, locked: boolean): void {
  o.set({
    lockMovementX: locked,
    lockMovementY: locked,
    lockScalingX: locked,
    lockScalingY: locked,
    lockRotation: locked,
    hasControls: !locked,
    selectable: true, // برای باز کردن قفل، انتخاب‌پذیر می‌ماند
    hoverCursor: locked ? 'not-allowed' : 'move',
  });
  canvas.requestRenderAll();
}

export function toggleLockActive(canvas: fabric.Canvas): boolean {
  const active = canvas.getActiveObject();
  if (!active) return false;
  const next = !isLocked(active);
  canvas.getActiveObjects().forEach((o) => setLocked(canvas, o, next));
  return next;
}

export type AlignKind = 'right' | 'left' | 'center-h' | 'top' | 'bottom' | 'center-v';

export function alignActive(canvas: fabric.Canvas, kind: AlignKind): void {
  const actives = canvas.getActiveObjects();
  if (actives.length < 2) return;
  const boxes = actives.map((o) => ({
    o,
    l: o.left ?? 0,
    t: o.top ?? 0,
    w: (o.width ?? 0) * (o.scaleX ?? 1),
    h: (o.height ?? 0) * (o.scaleY ?? 1),
  }));
  const minL = Math.min(...boxes.map((b) => b.l));
  const maxR = Math.max(...boxes.map((b) => b.l + b.w));
  const minT = Math.min(...boxes.map((b) => b.t));
  const maxB = Math.max(...boxes.map((b) => b.t + b.h));
  const cx = (minL + maxR) / 2;
  const cy = (minT + maxB) / 2;

  boxes.forEach((b) => {
    switch (kind) {
      case 'right':
        b.o.set({ left: maxR - b.w });
        break;
      case 'left':
        b.o.set({ left: minL });
        break;
      case 'center-h':
        b.o.set({ left: cx - b.w / 2 });
        break;
      case 'top':
        b.o.set({ top: minT });
        break;
      case 'bottom':
        b.o.set({ top: maxB - b.h });
        break;
      case 'center-v':
        b.o.set({ top: cy - b.h / 2 });
        break;
    }
    b.o.setCoords();
  });
  canvas.requestRenderAll();
}

/** فهرست لایه‌ها: بالایی اول */
export function layerList(canvas: fabric.Canvas): fabric.Object[] {
  return [...canvas.getObjects()].reverse().filter((o) => o.name !== 'page-bg-image');
}

export function typeLabel(o: fabric.Object): string {
  const t = (o.type ?? '').toLowerCase();
  if (o.name) return o.name;
  if (t.includes('i-text') || t === 'textbox' || t === 'text') return 'متن';
  if (t === 'rect') return 'مستطیل';
  if (t === 'circle') return 'دایره';
  if (t === 'ellipse') return 'بیضی';
  if (t === 'line') return 'خط';
  if (t === 'path') return 'شکل';
  if (t === 'polygon') return 'چندضلعی';
  if (t === 'group') return 'گروه';
  if (t === 'image') return 'تصویر';
  if (t === 'triangle') return 'مثلث';
  return t || 'شیء';
}
