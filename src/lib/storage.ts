/**
 * ذخیره‌سازی پایدار پروژه‌ها (localStorage — پایدارتر از حافظهٔ موقت مرورگر)
 * + امکان انتقال پروژه به‌صورت فایل `.jahangiri.json`
 */
import type { Project, ProjectMeta, ProjectCategory } from '../types';

const STORE_KEY = 'jahangiri.studio.projects.v1';
const LAST_KEY = 'jahangiri.studio.lastProject';

interface Store {
  list: Project[];
  lastId: string | null;
}

function emptyStore(): Store {
  return { list: [], lastId: null };
}

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return emptyStore();
    const data = JSON.parse(raw) as Store;
    if (!data || !Array.isArray(data.list)) return emptyStore();
    return { list: data.list, lastId: data.lastId ?? null };
  } catch {
    return emptyStore();
  }
}

export function persistStore(store: Store): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('quota') || e instanceof DOMException) {
      return {
        ok: false,
        error: 'فضای ذخیره‌سازی مرورگر پر شد. پروژه‌های قدیمی را حذف یا خروجی فایل بگیرید.',
      };
    }
    return { ok: false, error: 'خطا در ذخیره‌سازی مرورگر.' };
  }
}

export function listProjects(): ProjectMeta[] {
  return loadStore()
    .list.map(({ id, name, category, createdAt, updatedAt }) => ({
      id,
      name,
      category,
      createdAt,
      updatedAt,
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getProject(id: string): Project | null {
  return loadStore().list.find((p) => p.id === id) ?? null;
}

export function saveProject(project: Project): { ok: boolean; error?: string } {
  const store = loadStore();
  const idx = store.list.findIndex((p) => p.id === project.id);
  const next: Project = { ...project, updatedAt: Date.now() };
  if (idx >= 0) store.list[idx] = next;
  else store.list.push(next);
  store.lastId = next.id;
  return persistStore(store);
}

export function renameProject(id: string, name: string): { ok: boolean; error?: string } {
  const store = loadStore();
  const p = store.list.find((x) => x.id === id);
  if (!p) return { ok: false, error: 'پروژه پیدا نشد.' };
  p.name = name.trim() || p.name;
  p.updatedAt = Date.now();
  return persistStore(store);
}

export function deleteProject(id: string): { ok: boolean; error?: string } {
  const store = loadStore();
  store.list = store.list.filter((p) => p.id !== id);
  if (store.lastId === id) store.lastId = store.list[0]?.id ?? null;
  return persistStore(store);
}

export function duplicateProject(id: string): { ok: boolean; error?: string; newId?: string } {
  const store = loadStore();
  const src = store.list.find((p) => p.id === id);
  if (!src) return { ok: false, error: 'پروژه پیدا نشد.' };
  const copy: Project = {
    ...src,
    id: uid(),
    name: `${src.name} (کپی)`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  store.list.push(copy);
  const res = persistStore(store);
  return { ...res, newId: copy.id };
}

export function setLastProject(id: string | null): void {
  try {
    if (id) localStorage.setItem(LAST_KEY, id);
    else localStorage.removeItem(LAST_KEY);
  } catch {
    /* ignore */
  }
}

export function getLastProjectId(): string | null {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

export function uid(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function newProject(name: string, category: ProjectCategory = 'other'): Project {
  const now = Date.now();
  return {
    id: uid(),
    name,
    category,
    createdAt: now,
    updatedAt: now,
    page: {
      size: 'A4-p',
      width: 794,
      height: 1123,
      background: '#FFFFFF',
      margin: 38,
      showGrid: false,
      gridSize: 38,
      showPrintArea: true,
    },
    canvas: '',
  };
}

/** خروجی فایل پروژه برای انتقال بین دستگاه‌ها */
export function downloadProjectFile(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.replace(/[^\w؀-ۿ\- ]+/g, '_') || 'project'}.jahangiri.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function parseProjectFile(text: string): Project {
  const data = JSON.parse(text) as Project;
  if (!data || typeof data !== 'object' || !data.page || typeof data.canvas !== 'string') {
    throw new Error('ساختار فایل پروژه معتبر نیست.');
  }
  return {
    ...data,
    id: uid(),
    name: data.name || 'پروژه واردشده',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
