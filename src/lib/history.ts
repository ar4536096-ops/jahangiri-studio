/**
 * تاریخچهٔ واقعی Undo / Redo بر پایهٔ اسنپ‌شات کامل بوم
 */
import { fabric } from 'fabric';

/** خواص سفارشی که باید در JSON ذخیره شوند */
export const SERIALIZE_PROPS = [
  'name',
  'selectable',
  'evented',
  'hasControls',
  'hasBorders',
  'lockMovementX',
  'lockMovementY',
  'lockScalingX',
  'lockScalingY',
  'lockRotation',
  'editable',
  'padding',
  'strokeUniform',
];

export class History {
  private stack: string[] = [];
  private index = -1;
  private silent = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly max = 80;
  onChange: (() => void) | null = null;

  constructor(private canvas: fabric.Canvas) {
    canvas.on('object:added', () => this.schedule());
    canvas.on('object:removed', () => this.schedule());
    canvas.on('object:modified', () => this.commit());
    canvas.on('text:changed', () => this.schedule());
    canvas.on('path:created', () => this.commit());
  }

  private snapshot(): string {
    return JSON.stringify(this.canvas.toJSON(SERIALIZE_PROPS));
  }

  private schedule(): void {
    if (this.silent) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.commit(), 220);
  }

  commit(): void {
    if (this.silent) return;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const snap = this.snapshot();
    if (this.stack[this.index] === snap) return;
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(snap);
    if (this.stack.length > this.max) this.stack.shift();
    this.index = this.stack.length - 1;
    this.onChange?.();
  }

  /** اجرای چند تغییر به‌عنوان یک گام تاریخچه */
  runAsOne(fn: () => void): void {
    this.silent = true;
    try {
      fn();
    } finally {
      this.silent = false;
    }
    this.commit();
  }

  /** بارگذاری وضعیت جدید (باز کردن پروژه/قالب) به‌عنوان نقطهٔ شروع */
  reset(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.stack = [this.snapshot()];
    this.index = 0;
    this.onChange?.();
  }

  private restore(json: string): void {
    this.silent = true;
    this.canvas.loadFromJSON(json, () => {
      this.canvas.renderAll();
      this.silent = false;
      this.onChange?.();
    });
  }

  undo(): void {
    if (!this.canUndo) return;
    this.index -= 1;
    this.restore(this.stack[this.index]);
  }

  redo(): void {
    if (!this.canRedo) return;
    this.index += 1;
    this.restore(this.stack[this.index]);
  }

  get canUndo(): boolean {
    return this.index > 0;
  }

  get canRedo(): boolean {
    return this.index < this.stack.length - 1;
  }

  get state(): { canUndo: boolean; canRedo: boolean } {
    return { canUndo: this.canUndo, canRedo: this.canRedo };
  }
}
