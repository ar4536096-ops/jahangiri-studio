/**
 * JAHANGIRI STUDIO — تاریخچه‌ها
 * همهٔ کارهای انجام‌شده: پروژه‌های استودیو، عکس‌های ویرایش‌شده، تابلوی گوشی
 * ادامه/ویرایش ← دانلود ← اشتراک ← حذف دانه‌ای / حذف کل
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  History,
  Image as ImageIcon,
  Loader2,
  Monitor,
  PenLine,
  Share2,
  Trash2,
} from 'lucide-react';
import { fabric } from 'fabric';
import { ensureAllFonts } from '../lib/fonts';
import {
  deletePhoto,
  clearPhotos,
  listPhotos,
  type PhotoRecord,
} from '../lib/photoHistory';
import { deleteProject, getProject, listProjects, persistStore, setLastProject } from '../lib/storage';
import type { ProjectMeta } from '../types';
import { downloadBlob, shareBlob } from '../lib/share';
import { createCanvas, ctx2d, renderExport, type PresetId } from '../editor/imageOps';

type Kind = 'project' | 'photo' | 'board';
type Filter = 'all' | Kind;

interface HistItem {
  id: string;
  kind: Kind;
  title: string;
  updatedAt: number;
  meta: string;
  project?: ProjectMeta;
  photo?: PhotoRecord;
}

interface Props {
  onMenu: () => void;
  onOpenStudio: (projectId: string) => void;
  onEditPhoto: (photoId: string) => void;
}

const KIND_META: Record<Kind, { label: string; badge: string; icon: typeof Monitor }> = {
  project: { label: 'استودیو', badge: 'bg-lilac-100 text-lilac-700', icon: Monitor },
  photo: { label: 'عکس', badge: 'bg-amber-100 text-amber-700', icon: ImageIcon },
  board: { label: 'تابلو', badge: 'bg-teal-100 text-teal-700', icon: PenLine },
};

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'همه' },
  { id: 'project', label: 'استودیو' },
  { id: 'photo', label: 'عکس‌ها' },
  { id: 'board', label: 'تابلو' },
];

function faNum(n: number | string): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

function faDate(ts: number): string {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'همین حالا';
  if (m < 60) return `${faNum(m)} دقیقه پیش`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${faNum(h)} ساعت پیش`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'دیروز';
  if (d < 7) return `${faNum(d)} روز پیش`;
  try {
    return new Date(ts).toLocaleDateString('fa-IR');
  } catch {
    return '';
  }
}

function blobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  return createImageBitmap(blob).then((bmp) => {
    const c = createCanvas(bmp.width, bmp.height);
    ctx2d(c).drawImage(bmp, 0, 0);
    bmp.close();
    return c;
  });
}

function dataUrlToBlob(url: string): Promise<Blob> {
  return fetch(url).then((r) => {
    if (!r.ok) throw new Error('خواندن تصویر ممکن نشد.');
    return r.blob();
  });
}

/** رندر بوم پروژه به تصویر (برای بندانگشتی، دانلود و اشتراک) */
async function renderProjectImage(projectId: string, multiplier: number, quality: number): Promise<string> {
  const p = getProject(projectId);
  if (!p) throw new Error('پروژه پیدا نشد.');
  await ensureAllFonts();
  await document.fonts.ready.catch(() => undefined);
  const el = document.createElement('canvas');
  const c = new fabric.Canvas(el, {
    width: p.page.width,
    height: p.page.height,
    renderOnAddRemove: false,
    enableRetinaScaling: false,
    backgroundColor: p.page.background || '#ffffff',
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new Error('بارگذاری طرح طول کشید؛ دوباره تلاش کنید.')),
        15000,
      );
      c.loadFromJSON(p.canvas, () => {
        window.clearTimeout(timer);
        resolve();
      });
    });
    c.renderAll();
    return c.toDataURL({ format: 'jpeg', quality, multiplier, enableRetinaScaling: false });
  } finally {
    c.dispose();
  }
}

export default function HistoryPage({ onMenu, onOpenStudio, onEditPhoto }: Props) {
  const [items, setItems] = useState<HistItem[]>([]);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<Filter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; msg: string; run: () => Promise<void> } | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err'; id: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const toastTimer = useRef(0);

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ msg, kind, id: Date.now() });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const refresh = useCallback(async () => {
    const list: HistItem[] = [];
    for (const p of listProjects()) {
      list.push({ id: `pr_${p.id}`, kind: 'project', title: p.name, updatedAt: p.updatedAt, meta: faDate(p.updatedAt), project: p });
    }
    for (const r of await listPhotos()) {
      list.push({
        id: `ph_${r.id}`,
        kind: 'photo',
        title: r.title || 'عکس ویرایش‌شده',
        updatedAt: r.updatedAt,
        meta: `${faNum(r.w)}×${faNum(r.h)} · ${faDate(r.updatedAt)}`,
        photo: r,
      });
    }
    try {
      const raw = localStorage.getItem('jahangiri.board.v1');
      if (raw && Array.isArray(JSON.parse(raw)) && JSON.parse(raw).length > 0) {
        const ts = Number(localStorage.getItem('jahangiri.board.updatedAt') || 0);
        list.push({ id: 'board', kind: 'board', title: 'تابلوی نسخهٔ گوشی', updatedAt: ts, meta: faDate(ts) });
      }
    } catch {
      // تابلوی ذخیره‌نشده
    }
    list.sort((a, b) => b.updatedAt - a.updatedAt);
    setItems(list);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // بندانگشتی پروژه‌ها (رندر واقعی بوم، به‌ترتیب)
  useEffect(() => {
    let alive = true;
    void (async () => {
      for (const it of items) {
        if (it.kind !== 'project' || !it.project || thumbs[it.id] !== undefined) continue;
        try {
          const url = await renderProjectImage(it.project.id, 0.35, 0.72);
          if (!alive) return;
          setThumbs((t) => ({ ...t, [it.id]: url }));
        } catch {
          if (!alive) return;
          setThumbs((t) => ({ ...t, [it.id]: '' }));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [items, thumbs]);

  const thumbOf = (it: HistItem): string | undefined => {
    if (it.kind === 'photo') return it.photo?.thumb || undefined;
    if (it.kind === 'board') return localStorage.getItem('jahangiri.board.thumb') || undefined;
    return thumbs[it.id];
  };

  const withBusy = async (id: string, fn: () => Promise<void>) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'عملیات ناموفق بود.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  // ── اقدامات پروژه ──
  const continueProject = (it: HistItem) => {
    if (!it.project) return;
    // پروژهٔ انتخابی به‌عنوان «آخرین پروژه» ثبت می‌شود تا استودیو همان را باز کند
    setLastProject(it.project.id);
    onOpenStudio(it.project.id);
  };

  const downloadProject = (it: HistItem) =>
    withBusy(it.id, async () => {
      if (!it.project) return;
      const url = await renderProjectImage(it.project.id, 2, 0.94);
      const blob = await dataUrlToBlob(url);
      downloadBlob(blob, `${it.project.name || 'پروژه'}.png`);
      notify('PNG پروژه دانلود شد ✓');
    });

  const shareProject = (it: HistItem) =>
    withBusy(it.id, async () => {
      if (!it.project) return;
      const url = await renderProjectImage(it.project.id, 1.6, 0.92);
      const blob = await dataUrlToBlob(url);
      const res = await shareBlob(it.project.name || 'پروژه جهانگیری', blob, `${it.project.name || 'jahangiri'}.jpg`);
      afterShare(res, blob, `${it.project.name || 'jahangiri'}.jpg`);
    });

  // ── اقدامات عکس ──
  const photoExport = async (r: PhotoRecord): Promise<Blob> => {
    if (r.exportBlob) return r.exportBlob;
    const orig = await blobToCanvas(r.origBlob);
    const mask = await blobToCanvas(r.maskBlob);
    return renderExport(orig, mask, {
      fmt: 'jpeg',
      quality: 0.92,
      maxW: null,
      color: r.color,
      preset: r.preset as PresetId,
    });
  };

  const downloadPhoto = (it: HistItem) =>
    withBusy(it.id, async () => {
      if (!it.photo) return;
      const blob = await photoExport(it.photo);
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      downloadBlob(blob, `${it.photo.name || 'عکس'}.${ext}`);
      notify('عکس دانلود شد ✓');
    });

  const sharePhoto = (it: HistItem) =>
    withBusy(it.id, async () => {
      if (!it.photo) return;
      const blob = await photoExport(it.photo);
      const res = await shareBlob(it.photo.title || 'عکس جهانگیری', blob, `${it.photo.name || 'jahangiri-photo'}.jpg`);
      afterShare(res, blob, `${it.photo.name || 'jahangiri-photo'}.jpg`);
    });

  // ── اقدامات تابلو ──
  const boardBlob = async (): Promise<Blob> => {
    const url = localStorage.getItem('jahangiri.board.thumb');
    if (!url) throw new Error('تصویری از تابلو ذخیره نشده است.');
    return dataUrlToBlob(url);
  };

  const continueBoard = () => {
    window.location.href = 'takhteh.html';
  };

  const downloadBoard = (it: HistItem) =>
    withBusy(it.id, async () => {
      const blob = await boardBlob();
      downloadBlob(blob, 'takhteh-board.png');
      notify('تابلو دانلود شد ✓');
    });

  const shareBoard = (it: HistItem) =>
    withBusy(it.id, async () => {
      const blob = await boardBlob();
      const res = await shareBlob('تابلو جهانگیری', blob, 'takhteh-board.png');
      afterShare(res, blob, 'takhteh-board.png');
    });

  const afterShare = (res: 'shared' | 'copied' | 'failed', blob: Blob, filename: string) => {
    if (res === 'shared') notify('اشتراک باز شد ✓');
    else if (res === 'copied') notify('در کلیپ‌بورد کپی شد ✓');
    else {
      downloadBlob(blob, filename);
      notify('اشتراک در دسترس نیست — فایل دانلود شد.');
    }
  };

  // ── حذف‌ها ──
  const askDelete = (it: HistItem) =>
    setConfirm({
      title: 'حذف این مورد؟',
      msg: `«${it.title}» برای همیشه حذف می‌شود.`,
      run: async () => {
        if (it.kind === 'project' && it.project) deleteProject(it.project.id);
        else if (it.kind === 'photo' && it.photo) await deletePhoto(it.photo.id);
        else if (it.kind === 'board') {
          ['jahangiri.board.v1', 'jahangiri.board.updatedAt', 'jahangiri.board.thumb'].forEach((k) => localStorage.removeItem(k));
        }
        await refresh();
        notify('مورد حذف شد ✓');
      },
    });

  const askDeleteAll = () =>
    setConfirm({
      title: 'حذف همهٔ تاریخچه؟',
      msg: 'پروژه‌های استودیو، عکس‌های ویرایش‌شده و تابلوی گوشی برای همیشه پاک می‌شوند. این عمل برگشت‌پذیر نیست.',
      run: async () => {
        persistStore({ list: [], lastId: null });
        await clearPhotos();
        ['jahangiri.board.v1', 'jahangiri.board.updatedAt', 'jahangiri.board.thumb'].forEach((k) => localStorage.removeItem(k));
        setThumbs({});
        await refresh();
        notify('همهٔ تاریخچه پاک شد ✓');
      },
    });

  const visible = filter === 'all' ? items : items.filter((i) => i.kind === filter);
  const counts: Record<Filter, number> = {
    all: items.length,
    project: items.filter((i) => i.kind === 'project').length,
    photo: items.filter((i) => i.kind === 'photo').length,
    board: items.filter((i) => i.kind === 'board').length,
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-ink text-white flex flex-col">
      {/* پس‌زمینه */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute inset-0 opacity-[0.12] bg-[radial-gradient(rgba(255,255,255,.9)_1px,transparent_1px)] [background-size:26px_26px]" />
        <div className="orb-drift absolute -top-32 -right-24 w-[24rem] h-[24rem] rounded-full bg-lilac-600/25 blur-3xl" />
        <div className="orb-drift absolute -bottom-40 -left-20 w-[26rem] h-[26rem] rounded-full bg-sky-500/15 blur-3xl" style={{ animationDelay: '-9s' }} />
      </div>

      {/* سربرگ */}
      <header className="relative h-14 shrink-0 flex items-center gap-2.5 px-3 sm:px-5 border-b border-white/10 bg-ink/70 backdrop-blur">
        <button className="btn btn-soft !px-3 !bg-white/15 !border-white/20 !text-white/90 hover:!bg-white/25" title="بازگشت به منو" onClick={onMenu}>
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">منو</span>
        </button>
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-soft shrink-0">
          <History className="w-4.5 h-4.5 text-white" />
        </span>
        <h1 className="font-display text-lg text-white">تاریخچه‌ها</h1>
        <span className="text-[11px] font-black bg-white/10 rounded-full px-2.5 py-1 text-white/70">{faNum(items.length)} مورد</span>
        <div className="ms-auto flex items-center gap-2">
          <button
            className="btn btn-danger !px-3 !py-2 disabled:opacity-40"
            title="حذف همه"
            onClick={askDeleteAll}
            disabled={items.length === 0}
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">حذف همه</span>
          </button>
        </div>
      </header>

      {/* بدنه */}
      <main className="relative flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6">
        {/* فیلترها */}
        <div className="flex flex-wrap gap-2 mb-5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-xs font-black transition ${
                filter === f.id ? 'bg-lilac-500 text-white shadow-soft' : 'bg-white/15 text-white/90 hover:bg-white/25 hover:text-white'
              }`}
            >
              {f.label}
              <span className="mr-1.5 opacity-70">{faNum(counts[f.id])}</span>
            </button>
          ))}
        </div>

        {/* لیست */}
        {!loaded ? (
          <div className="flex items-center justify-center py-24 text-white/50">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 sm:py-24 flex flex-col items-center text-center animate-slide-up">
            <span className="w-20 h-20 rounded-3xl bg-white/10 border border-white/15 flex items-center justify-center">
              <History className="w-10 h-10 text-lilac-300" />
            </span>
            <h2 className="mt-5 font-display text-2xl text-white">هنوز کاری ذخیره نشده</h2>
            <p className="mt-2.5 text-sm text-white/50 leading-7 max-w-md">
              پروژه‌های استودیو، عکس‌های ویرایش‌شده و تابلوی نسخهٔ گوشی خودکار همین‌جا جمع می‌شوند؛
              <br />
              بعد از هر کار می‌توانید از همین‌جا ادامه دهید، دانلود کنید یا به اشتراک بگذارید.
            </p>
            <button className="btn btn-primary mt-6 !px-8 !py-3" onClick={onMenu}>
              <ArrowLeft className="w-4 h-4" /> بازگشت به منو
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-white/45 text-sm">در این دسته موردی نیست.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((it) => {
              const K = KIND_META[it.kind];
              const thumb = thumbOf(it);
              const busy = busyId === it.id;
              return (
                <div
                  key={it.id}
                  data-kind={it.kind}
                  className="group bg-white rounded-3xl overflow-hidden shadow-soft hover:shadow-pop transition-all duration-200 hover:-translate-y-1 flex flex-col animate-slide-up"
                >
                  {/* بندانگشتی */}
                  <div className="relative h-36 bg-[#17151f] overflow-hidden">
                    {thumb ? (
                      <img src={thumb} alt="" className="w-full h-full object-cover" draggable={false} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <div className="absolute inset-0 animate-pulse bg-white/5" />
                        <K.icon className="w-8 h-8 text-white/25 relative" />
                      </div>
                    )}
                    <span className={`absolute top-2.5 right-2.5 text-[10px] font-black rounded-full px-2.5 py-1 ${K.badge}`}>
                      {K.label}
                    </span>
                    {busy && (
                      <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-white" />
                      </span>
                    )}
                  </div>

                  {/* متن */}
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-black text-sm text-ink leading-6 line-clamp-2 min-h-[1.5rem]" title={it.title}>
                      {it.title}
                    </h3>
                    <p className="text-[11px] text-ink/45 mt-1">{it.meta}</p>

                    {/* اقدامات */}
                    <div className="flex items-center gap-1.5 mt-3.5 pt-3 border-t border-lilac-50">
                      {it.kind === 'project' && (
                        <button
                          className="btn btn-primary !px-3 !py-2 text-xs flex-1"
                          title="ادامه"
                          disabled={busy}
                          onClick={() => continueProject(it)}
                        >
                          ادامه
                        </button>
                      )}
                      {it.kind === 'photo' && (
                        <button
                          className="btn btn-primary !px-3 !py-2 text-xs flex-1"
                          title="ویرایش"
                          disabled={busy}
                          onClick={() => onEditPhoto(it.photo!.id)}
                        >
                          ویرایش
                        </button>
                      )}
                      {it.kind === 'board' && (
                        <button
                          className="btn btn-primary !px-3 !py-2 text-xs flex-1"
                          title="ادامه"
                          disabled={busy}
                          onClick={continueBoard}
                        >
                          ادامه
                        </button>
                      )}

                      <button
                        className="btn btn-soft !p-2 !bg-lilac-50 !border-lilac-100 !text-lilac-700 disabled:opacity-40"
                        title="دانلود"
                        disabled={busy}
                        onClick={() => (it.kind === 'project' ? downloadProject(it) : it.kind === 'photo' ? downloadPhoto(it) : downloadBoard(it))}
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        className="btn btn-soft !p-2 !bg-lilac-50 !border-lilac-100 !text-lilac-700 disabled:opacity-40"
                        title="اشتراک"
                        disabled={busy}
                        onClick={() => (it.kind === 'project' ? shareProject(it) : it.kind === 'photo' ? sharePhoto(it) : shareBoard(it))}
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        className="btn btn-soft !p-2 !bg-rose-50 !border-rose-100 !text-rose-600 disabled:opacity-40"
                        title="حذف"
                        disabled={busy}
                        onClick={() => askDelete(it)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* دیالوگ تأیید */}
      {confirm && (
        <div className="fixed inset-0 z-50 bg-ink/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={() => setConfirm(null)}>
          <div className="card w-full max-w-sm animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-black text-lg">{confirm.title}</h2>
            <p className="text-sm text-ink/60 leading-7 mt-2">{confirm.msg}</p>
            <div className="flex gap-2 mt-5">
              <button className="btn btn-soft flex-1" onClick={() => setConfirm(null)}>
                انصراف
              </button>
              <button
                className="btn btn-danger flex-1"
                onClick={() => {
                  const run = confirm.run;
                  setConfirm(null);
                  void run().catch((e) => notify(e instanceof Error ? e.message : 'خطا در حذف.', 'err'));
                }}
              >
                <Trash2 className="w-4 h-4" /> حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* اعلان */}
      {toast && (
        <div
          key={toast.id}
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 animate-slide-up rounded-2xl px-5 py-2.5 text-sm font-black shadow-pop border ${
            toast.kind === 'ok' ? 'bg-white text-ink border-lilac-100' : 'bg-rose-600 text-white border-rose-400'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
