/**
 * خروجی واقعی: PNG / JPG / PDF چاپی / چاپ مستقیم
 * ابعاد واقعی صفحه (میلی‌متر) و فونت‌های فارسی حفظ می‌شوند چون خروجی
 * از رندر باکیفیت بوم (تا ۴ برابر) تولید می‌شود.
 */
import { jsPDF } from 'jspdf';
import { fabric } from 'fabric';
import { ensureAllFonts } from './fonts';

export const PX_TO_MM = 25.4 / 96;

export function pxToMm(px: number): number {
  return px * PX_TO_MM;
}

/** آماده‌سازی: فونت‌ها کامل لود شوند تا متن فارسی در خروجی نخوان */
async function prepare(): Promise<void> {
  await ensureAllFonts();
  await document.fonts.ready.catch(() => undefined);
}

function snapshotDataUrl(
  canvas: fabric.Canvas,
  format: 'png' | 'jpeg',
  multiplier: number,
  quality = 0.94,
): string {
  return canvas.toDataURL({
    format,
    multiplier,
    quality,
    enableRetinaScaling: false,
  });
}

export async function exportPNG(canvas: fabric.Canvas, multiplier = 3): Promise<string> {
  await prepare();
  return snapshotDataUrl(canvas, 'png', multiplier);
}

export async function exportJPG(
  canvas: fabric.Canvas,
  multiplier = 3,
  quality = 0.92,
): Promise<string> {
  await prepare();
  return snapshotDataUrl(canvas, 'jpeg', multiplier, quality);
}

function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadPNG(canvas: fabric.Canvas, filename: string, multiplier = 3): Promise<void> {
  const url = await exportPNG(canvas, multiplier);
  triggerDownload(url, filename.endsWith('.png') ? filename : `${filename}.png`);
}

export async function downloadJPG(canvas: fabric.Canvas, filename: string, multiplier = 3): Promise<void> {
  const url = await exportJPG(canvas, multiplier);
  triggerDownload(url, filename.endsWith('.jpg') ? filename : `${filename}.jpg`);
}

/**
 * PDF با کیفیت چاپ — اندازهٔ واقعی صفحه بر حسب میلی‌متر
 * (A4 عرض ۲۱۰mm ← ۷۹۴px در مبنای ۹۶dpi)
 */
export async function downloadPDF(
  canvas: fabric.Canvas,
  filename: string,
  pageWidthPx: number,
  pageHeightPx: number,
  multiplier = 4,
): Promise<void> {
  await prepare();
  const wMm = pxToMm(pageWidthPx);
  const hMm = pxToMm(pageHeightPx);
  const orientation = pageWidthPx > pageHeightPx ? 'landscape' : 'portrait';
  const doc = new jsPDF({
    unit: 'mm',
    format: [wMm, hMm],
    orientation,
    compress: true,
  });
  const img = snapshotDataUrl(canvas, 'png', multiplier);
  doc.addImage(img, 'PNG', 0, 0, wMm, hMm, undefined, 'FAST');
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/** چاپ مستقیم از طریق iframe (بدون پنجرهٔ بازشوی مزاحم) */
export async function printCanvas(canvas: fabric.Canvas, pageWidthPx: number, pageHeightPx: number): Promise<void> {
  await prepare();
  const url = await exportPNG(canvas, 3);
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText =
    'position:fixed;right:-10000px;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) {
    frame.remove();
    throw new Error('چاپ در این مرورگر پشتیبانی نمی‌شود.');
  }
  const landscape = pageWidthPx > pageHeightPx;
  doc.open();
  doc.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8">
<title>چاپ JAHANGIRI STUDIO</title>
<style>
  @page { size: ${pxToMm(pageWidthPx)}mm ${pxToMm(pageHeightPx)}mm; margin: 0; }
  html,body{margin:0;padding:0;background:#fff;}
  img{width:100%;height:auto;display:block;}
  ${landscape ? '' : ''}
</style></head><body><img src="${url}" onload="setTimeout(function(){window.focus();window.print();},150)"/></body></html>`);
  doc.close();
  setTimeout(() => {
    frame.remove();
  }, 60000);
}
