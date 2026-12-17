/**
 * بوم ویرایشگر — راه‌اندازی Fabric.js، ابزارها، زوم، راهنماها و میان‌برها
 */
import { useEffect, useRef } from 'react';
import { fabric } from 'fabric';
import type { PageSetup, ToolId } from '../types';
import { History } from '../lib/history';

export interface EditorHooks {
  onReady: (canvas: fabric.Canvas, history: History) => void;
  onSelectionChange: (objs: fabric.Object[]) => void;
  onHistoryChange: (state: { canUndo: boolean; canRedo: boolean }) => void;
  onDirty: () => void;
  onToolDone: () => void;
  /** چسباندن تصویر از کلیپ‌بورد (Ctrl+V) */
  onPasteImage?: (dataUrl: string) => void;
  /** کلید Escape: برگشت به انتخاب و بستن پنل */
  onEscape?: () => void;
}

interface Props extends EditorHooks {
  page: PageSetup;
  tool: ToolId;
  zoom: number;
  onZoomChange: (z: number) => void;
  penColor: string;
  penWidth: number;
}

export default function EditorCanvas({ page, tool, zoom, onZoomChange, penColor, penWidth, ...hooks }: Props) {
  const holderRef = useRef<HTMLDivElement>(null);
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<fabric.Canvas | null>(null);
  const historyRef = useRef<History | null>(null);
  const toolRef = useRef<ToolId>(tool);
  const pageRef = useRef(page);
  const hooksRef = useRef(hooks);
  const panRef = useRef<{ x: number; y: number; sl: number; st: number } | null>(null);

  toolRef.current = tool;
  pageRef.current = page;
  hooksRef.current = hooks;

  /* ── راه‌اندازی یک‌باره ─────────────────────────────── */
  useEffect(() => {
    if (!canvasElRef.current) return;
    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: pageRef.current.width,
      height: pageRef.current.height,
      backgroundColor: pageRef.current.background,
      preserveObjectStacking: true,
      selection: true,
      stopContextMenu: true,
      fireRightClick: false,
      controlsAboveOverlay: true,
      selectionColor: 'rgba(155, 111, 216, 0.12)',
      selectionBorderColor: '#9B6FD8',
      selectionLineWidth: 1,
      uniformScaling: false,
    });
    canvas.selectionKey = 'shiftKey';
    canvasRef.current = canvas;

    const history = new History(canvas);
    historyRef.current = history;
    history.onChange = () => {
      hooksRef.current.onHistoryChange(history.state);
      hooksRef.current.onDirty();
    };

    /* انتخاب */
    const emitSelection = () => hooksRef.current.onSelectionChange(canvas.getActiveObjects());
    canvas.on('selection:created', emitSelection);
    canvas.on('selection:updated', emitSelection);
    canvas.on('selection:cleared', () => hooksRef.current.onSelectionChange([]));

    /* راهنمای شبکه / حاشیه چاپ روی لایهٔ بالا (در خروجی نمایش داده نمی‌شود) */
    const drawOverlay = () => {
      const c = canvasRef.current;
      if (!c) return;
      if ((c as unknown as { __msExporting?: boolean }).__msExporting) return;
      const ctx = (c as unknown as { contextTop?: CanvasRenderingContext2D }).contextTop;
      if (!ctx) return;
      const p = pageRef.current;
      ctx.save();
      try {
        if (p.showGrid && p.gridSize > 4) {
          ctx.strokeStyle = 'rgba(124, 78, 194, 0.13)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let x = p.gridSize; x < p.width; x += p.gridSize) {
            ctx.moveTo(Math.round(x) + 0.5, 0);
            ctx.lineTo(Math.round(x) + 0.5, p.height);
          }
          for (let y = p.gridSize; y < p.height; y += p.gridSize) {
            ctx.moveTo(0, Math.round(y) + 0.5);
            ctx.lineTo(p.width, Math.round(y) + 0.5);
          }
          ctx.stroke();
        }
        if (p.showPrintArea && p.margin > 0) {
          const m = p.margin;
          // محوشدگی بیرون محدودهٔ چاپ
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(0, 0, p.width, m);
          ctx.fillRect(0, p.height - m, p.width, m);
          ctx.fillRect(0, m, m, p.height - m * 2);
          ctx.fillRect(p.width - m, m, m, p.height - m * 2);
          ctx.setLineDash([9, 7]);
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = 'rgba(155, 111, 216, 0.9)';
          ctx.strokeRect(m, m, p.width - m * 2, p.height - m * 2);
          ctx.setLineDash([]);
          ctx.direction = 'rtl';
          ctx.font = '600 12px Vazirmatn, Tahoma, sans-serif';
          ctx.fillStyle = 'rgba(124, 78, 194, 0.95)';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText('محدوده چاپ', p.width - m - 6, m - 5);
        }
      } finally {
        ctx.restore();
      }
    };
    canvas.on('after:render', drawOverlay);

    /* کلیک ابزارها */
    canvas.on('mouse:down', (opt) => {
      const t = toolRef.current;
      const e = opt.e as MouseEvent;
      if (t === 'text') {
        const p = canvas.getPointer(e);
        const itext = new fabric.IText('متن خود را بنویسید', {
          left: p.x,
          top: p.y,
          originX: 'right',
          fontSize: 36,
          fontFamily: 'Vazirmatn',
          fill: '#14121A',
          textAlign: 'right',
          direction: 'rtl',
          name: 'text',
          borderColor: '#9B6FD8',
          cornerColor: '#7C4EC2',
          cornerStyle: 'circle',
        } as fabric.ITextOptions);
        canvas.add(itext);
        canvas.setActiveObject(itext);
        itext.enterEditing?.();
        itext.selectAll?.();
        canvas.requestRenderAll();
        hooksRef.current.onToolDone();
      } else if (t === 'erase') {
        const target = opt.target as fabric.Object | undefined;
        if (target && target.selectable !== false && target.name !== 'page-bg-image') {
          canvas.remove(target);
          canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
      }
    });

    /* پن با کشیدن موس */
    canvas.on('mouse:down', (opt) => {
      if (toolRef.current !== 'pan' || !scrollRef.current) return;
      const e = opt.e as MouseEvent;
      panRef.current = {
        x: e.clientX,
        y: e.clientY,
        sl: scrollRef.current.scrollLeft,
        st: scrollRef.current.scrollTop,
      };
    });
    canvas.on('mouse:move', (opt) => {
      if (toolRef.current !== 'pan' || !panRef.current || !scrollRef.current) return;
      const e = opt.e as MouseEvent;
      scrollRef.current.scrollLeft = panRef.current.sl - (e.clientX - panRef.current.x);
      scrollRef.current.scrollTop = panRef.current.st - (e.clientY - panRef.current.y);
    });
    canvas.on('mouse:up', () => {
      panRef.current = null;
    });

    hooksRef.current.onReady(canvas, history);
    history.reset();

    return () => {
      canvas.dispose();
      canvasRef.current = null;
      historyRef.current = null;
    };
  }, []);

  /* ── ابزار فعال ────────────────────────────────────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.isDrawingMode = tool === 'draw';
    canvas.selection = tool === 'select';
    canvas.defaultCursor =
      tool === 'pan'
        ? 'grab'
        : tool === 'erase'
          ? 'crosshair'
          : tool === 'text'
            ? 'text'
            : 'default';
    canvas.hoverCursor = tool === 'select' ? 'move' : canvas.defaultCursor;

    canvas.getObjects().forEach((o) => {
      if (o.name === 'page-bg-image') return;
      o.evented = tool === 'select' || tool === 'erase';
    });

    if (tool === 'draw') {
      const brush = new fabric.PencilBrush(canvas);
      brush.color = penColor;
      brush.width = penWidth;
      brush.decimate = 1.2;
      canvas.freeDrawingBrush = brush;
    }
    if (tool !== 'select') canvas.discardActiveObject();
    canvas.requestRenderAll();
  }, [tool, penColor, penWidth]);

  /* ── ابعاد و رنگ صفحه ─────────────────────────────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setDimensions({ width: page.width, height: page.height });
    canvas.backgroundColor = page.background;
    canvas.requestRenderAll();
  }, [page.width, page.height, page.background]);

  /* ── میان‌برهای صفحه‌کلید ──────────────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const canvas = canvasRef.current;
      const history = historyRef.current;
      if (!canvas || !history) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const active = canvas.getActiveObject();
      if (active && (active as fabric.IText).isEditing) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        hooksRef.current.onEscape?.();
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        history.undo();
      } else if (ctrl && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        history.redo();
      } else if (ctrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        hooksRef.current.onDirty();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (active) {
          e.preventDefault();
          canvas.getActiveObjects().forEach((o) => canvas.remove(o));
          canvas.discardActiveObject();
          canvas.requestRenderAll();
        }
      } else if (ctrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        void import('./canvas/canvasUtils').then(({ duplicateActive }) => duplicateActive(canvas));
      } else if (ctrl && e.key.toLowerCase() === 'g' && !e.shiftKey) {
        e.preventDefault();
        void import('./canvas/canvasUtils').then(({ groupActive }) => groupActive(canvas));
      } else if (ctrl && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        void import('./canvas/canvasUtils').then(({ ungroupActive }) => ungroupActive(canvas));
      } else if (ctrl && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        canvas.discardActiveObject();
        const objs = canvas.getObjects().filter((o) => o.selectable !== false && o.visible !== false);
        if (objs.length) {
          canvas.setActiveObject(new fabric.ActiveSelection(objs, { canvas }));
          canvas.requestRenderAll();
        }
      } else if (e.key.startsWith('Arrow') && active) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        canvas.getActiveObjects().forEach((o) => {
          o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
          o.setCoords();
        });
        canvas.requestRenderAll();
        history.commit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── چسباندن تصویر از کلیپ‌بورد ─────────────────── */
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (!file) continue;
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = () => hooksRef.current.onPasteImage?.(String(reader.result));
          reader.readAsDataURL(file);
          return;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  /* ── زوم با اسکرول ماوس (Ctrl) ────────────────────── */
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.08 : 0.08;
      const next = Math.min(4, Math.max(0.2, zoomRef.current + delta));
      onZoomChange(Math.round(next * 100) / 100);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onZoomChange]);

  return (
    <div
      ref={scrollRef}
      className="absolute inset-0 overflow-auto scroll-thin bg-[#E7E1F1] bg-[radial-gradient(circle_at_20%_10%,#F3EEFB,transparent_45%),radial-gradient(circle_at_80%_90%,#EDE6F8,transparent_40%)]"
      style={{ direction: 'ltr' }}
    >
      <div
        className="relative"
        style={{ width: Math.max(page.width * zoom + 80, 100), height: Math.max(page.height * zoom + 80, 100) }}
      >
        <div
          ref={holderRef}
          className="absolute"
          style={{
            left: 40,
            top: 40,
            width: page.width,
            height: page.height,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          <canvas ref={canvasElRef} />
        </div>
      </div>
    </div>
  );
}
