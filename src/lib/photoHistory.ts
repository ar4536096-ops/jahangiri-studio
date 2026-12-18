/**
 * تاریخچهٔ عکس‌های ویرایش‌شده — IndexedDB
 * هر ورودی: تصویر اصلی + ماسک + پارامترهای رنگ برای «ادامهٔ ویرایش»
 * + بندانگشتی و خروجی نهایی برای دانلود و اشتراک فوری
 */

export interface PhotoRecord {
  id: string;
  title: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  /** بندانگشتی JPEG (dataURL) */
  thumb: string;
  /** تصویر اصلی JPEG — بدون شفافیت */
  origBlob: Blob;
  /** ماسک PNG (شفافیت = حذف‌شده) */
  maskBlob: Blob;
  /** آخرین خروجی نهایی برای دانلود/اشتراک سریع */
  exportBlob: Blob | null;
  w: number;
  h: number;
  color: { b: number; c: number; s: number };
  preset: string;
}

const DB_NAME = 'jahangiri-history';
const DB_VERSION = 1;
const STORE = 'photos';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB در دسترس نیست.'));
    } catch (e) {
      reject(e);
    }
  });
  return dbPromise;
}

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('خطا در تاریخچه.'));
  });
}

export async function savePhoto(rec: PhotoRecord): Promise<void> {
  await withStore('readwrite', (s) => s.put(rec) as IDBRequest<unknown>);
}

export async function listPhotos(): Promise<PhotoRecord[]> {
  try {
    const all = await withStore<PhotoRecord[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRecord[]>);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function getPhoto(id: string): Promise<PhotoRecord | null> {
  try {
    return (await withStore<PhotoRecord | undefined>('readonly', (s) => s.get(id) as IDBRequest<PhotoRecord | undefined>)) ?? null;
  } catch {
    return null;
  }
}

export async function deletePhoto(id: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(id) as IDBRequest<unknown>);
}

export async function clearPhotos(): Promise<void> {
  await withStore('readwrite', (s) => s.clear() as IDBRequest<unknown>);
}

export function newPhotoId(): string {
  return `ph_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
