/**
 * اشتراک‌گذاری واقعی فایل:
 * Web Share API (گوشی/دسکتاپ) ← کپی تصویر در کلیپ‌بورد ← شکست (فراخواننده دانلود می‌کند)
 */

export type ShareResult = 'shared' | 'copied' | 'failed';

async function blobToPng(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas ناموجود');
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('تولید PNG ممکن نشد.'))), 'image/png');
  });
}

export async function shareBlob(title: string, blob: Blob, filename: string): Promise<ShareResult> {
  //۱) اشتراک سیستمی با فایل
  try {
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
      share?: (data: ShareData) => Promise<void>;
    };
    if (nav.share) {
      const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      if (nav.canShare?.({ files: [file] })) {
        try {
          // محافظ زمان‌سنج: اگر دیالوگ اشتراک هرگز باز/بسته نشد، گیر نکند
          const outcome = await Promise.race([
            nav.share({ title, files: [file] }).then(
              () => 'shared' as const,
              (e: unknown) => {
                if (e instanceof DOMException && e.name === 'AbortError') return 'shared' as const; // انصراف کاربر
                return null;
              },
            ),
            new Promise<null>((res) => window.setTimeout(() => res(null), 6000)),
          ]);
          if (outcome) return outcome;
        } catch {
          // به مسیر بعد برو
        }
      }
    }
  } catch {
    // ادامه
  }

  //۲) کپی تصویر در کلیپ‌بورد — با محافظ زمان‌سنج (نوشتن بعضی مرورگرها معلق می‌ماند)
  try {
    if (blob.type.startsWith('image/') && navigator.clipboard && 'ClipboardItem' in window) {
      const png = blob.type === 'image/png' ? blob : await blobToPng(blob);
      const copied = await Promise.race([
        navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]).then(() => true, () => false),
        new Promise<boolean>((res) => window.setTimeout(() => res(false), 3000)),
      ]);
      if (copied) return 'copied';
    }
  } catch {
    // ادامه
  }

  return 'failed';
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
