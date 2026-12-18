/**
 * JAHANGIRI STUDIO — محیط اصلی طراحی
 * مدیریت پروژه، ذخیرهٔ خودکار، ابزارها، پنل‌ها و خروجی‌ها
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { fabric } from 'fabric';
import {
  Download,
  FilePlus2,
  FolderOpen,
  Loader2,
  LogOut,
  Menu as MenuIcon,
  Printer,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react';
import type { PageSetup, Project, ToolId } from '../types';
import { History, SERIALIZE_PROPS } from '../lib/history';
import {
  getLastProjectId,
  getProject,
  loadStore,
  newProject,
  saveProject,
  setLastProject,
  uid,
} from '../lib/storage';
import { ensureAllFonts } from '../lib/fonts';
import { printCanvas } from '../lib/export';
import type { TemplateDef } from './canvas/templates';
import EditorCanvas from './EditorCanvas';
import ToolRail, { type PanelId } from './ToolRail';
import PropertiesPanel from './panels/PropertiesPanel';
import TextPanel from './panels/TextPanel';
import ShapesPanel from './panels/ShapesPanel';
import DrawPanel from './panels/DrawPanel';
import ClipartPanel from './panels/ClipartPanel';
import TemplatesPanel from './panels/TemplatesPanel';
import PagePanel from './panels/PagePanel';
import SmartPanel from './panels/SmartPanel';
import LayersPanel from './panels/LayersPanel';
import ProjectsDialog from './panels/ProjectsDialog';
import ExportDialog from './panels/ExportDialog';
import { PanelHeader } from './ui';

/* ───────────────── Context مشترک پنل‌ها ───────────────── */

export interface StudioContext {
  canvas: fabric.Canvas | null;
  history: History | null;
  page: PageSetup;
  updatePage: (patch: Partial<PageSetup>) => void;
  tool: ToolId;
  setTool: (t: ToolId) => void;
  penColor: string;
  setPenColor: (c: string) => void;
  penWidth: number;
  setPenWidth: (w: number) => void;
  selection: fabric.Object[];
  refreshSelection: () => void;
  /** ثبت تغییر در تاریخچه + علامت ذخیره */
  commit: () => void;
  saveNow: () => void;
  notify: (msg: string, kind?: 'ok' | 'err') => void;
  openPanel: PanelId;
  setOpenPanel: (p: PanelId) => void;
  applyTemplate: (t: TemplateDef) => void;
  project: Project;
  renameProjectLocal: (name: string) => void;
  openProject: (id: string) => void;
  /** نسخهٔ بوم برای به‌روزرسانی لایه‌ها و پنل‌ها */
  canvasVersion: number;
  zoom: number;
  setZoom: (z: number) => void;
  addImageObject: (dataUrl: string, name?: string) => void;
}

const Ctx = createContext<StudioContext | null>(null);

export function useStudio(): StudioContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStudio outside provider');
  return ctx;
}

/* ───────────────── صفحهٔ استودیو ───────────────── */

interface Props {
  onLogout: () => void;
  /** بازگشت به منوی اصلی (نسخه کامپیوتر / گوشی) */
  onMenu?: () => void;
}

const AUTOSAVE_MS = 900;

export default function StudioPage({ onLogout, onMenu }: Props) {
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [selection, setSelection] = useState<fabric.Object[]>([]);
  const [tool, setTool] = useState<ToolId>('select');
  const [openPanel, setOpenPanel] = useState<PanelId>(null);
  const [penColor, setPenColor] = useState('#7C4EC2');
  const [penWidth, setPenWidth] = useState(6);
  const [zoom, setZoom] = useState(0.75);
  const [canvasVersion, setCanvasVersion] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'dirty' | 'saving'>('saved');
  const [toast, setToast] = useState<{ id: number; msg: string; kind: 'ok' | 'err' } | null>(null);
  const [showProjects, setShowProjects] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [printing, setPrinting] = useState(false);

  /** چاپ مستقیم: بدون دیالوگ، پیش‌نمایش پرینتر باز می‌شود */
  const directPrint = async () => {
    if (!canvas || printing) return;
    setPrinting(true);
    try {
      await printCanvas(canvas, project.page.width, project.page.height);
      notify('پنجرهٔ چاپ باز شد');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'چاپ ممکن نشد.', 'err');
    } finally {
      setPrinting(false);
    }
  };
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const [project, setProject] = useState<Project>(() => {
    const lastId = getLastProjectId();
    const fromLast = lastId ? getProject(lastId) : null;
    if (fromLast) return fromLast;
    const store = loadStore();
    if (store.list.length) return store.list[0];
    const fresh = newProject('طرح بدون عنوان', 'other');
    saveProject(fresh);
    setLastProject(fresh.id);
    return fresh;
  });

  const projectRef = useRef(project);
  projectRef.current = project;
  const canvasRef = useRef<fabric.Canvas | null>(null);
  const historyRef = useRef<History | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ id: Date.now(), msg, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  /* راهنمای خوش‌آمد (یک بار در هر نشست) */
  useEffect(() => {
    try {
      if (sessionStorage.getItem('jahangiri.welcomed')) return;
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => {
      notify('خوش آمدید 👋 از ریل کناری شروع کنید: قالب‌ها، شکل‌ها، ساعت و جدول و ابزار هوشمند');
      try {
        sessionStorage.setItem('jahangiri.welcomed', '1');
      } catch {
        /* ignore */
      }
    }, 1400);
    return () => clearTimeout(t);
  }, [notify]);

  /* ── ذخیره‌سازی ─────────────────────────────────── */
  const saveNow = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    setSaveStatus('saving');
    const json = JSON.stringify(c.toJSON(SERIALIZE_PROPS));
    const current = projectRef.current;
    const res = saveProject({ ...current, canvas: json });
    if (res.ok) {
      setSaveStatus('saved');
    } else {
      setSaveStatus('dirty');
      notify(res.error ?? 'خطا در ذخیره‌سازی', 'err');
    }
  }, [notify]);

  const markDirty = useCallback(() => {
    setSaveStatus('dirty');
    setCanvasVersion((v) => v + 1);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveNow(), AUTOSAVE_MS);
  }, [saveNow]);

  /* ── آماده‌سازی بوم ─────────────────────────────── */
  const handleReady = useCallback(
    (c: fabric.Canvas, h: History) => {
      canvasRef.current = c;
      historyRef.current = h;
      setCanvas(c);
      setHistory(h);

      // بارگذاری محتوای پروژه
      const p = projectRef.current;
      const start = () => {
        if (p.canvas) {
          c.loadFromJSON(p.canvas, () => {
            c.backgroundColor = p.page.background;
            c.renderAll();
            h.reset();
            setCanvasVersion((v) => v + 1);
          });
        } else {
          c.backgroundColor = p.page.background;
          c.requestRenderAll();
          h.reset();
        }
        // زوم مناسب فضا
        requestAnimationFrame(() => {
          const box = workspaceRef.current?.getBoundingClientRect();
          if (box) {
            const z = Math.min((box.width - 90) / p.page.width, (box.height - 90) / p.page.height, 1);
            setZoom(Math.max(0.2, Math.round(z * 100) / 100));
          }
        });
      };
      void ensureAllFonts().then(start);
    },
    [],
  );

  const handleSelectionChange = useCallback((objs: fabric.Object[]) => {
    setSelection(objs);
    setCanvasVersion((v) => v + 1);
  }, []);

  const handleHistoryChange = useCallback((s: { canUndo: boolean; canRedo: boolean }) => {
    setHistoryState(s);
  }, []);

  const handleDirty = useCallback(() => {
    markDirty();
  }, [markDirty]);

  const handleToolDone = useCallback(() => setTool('select'), []);

  const commit = useCallback(() => {
    historyRef.current?.commit();
    markDirty();
  }, [markDirty]);

  /* ── بارگذاری پروژه ─────────────────────────────── */
  const loadProjectInto = useCallback(
    (p: Project) => {
      const c = canvasRef.current;
      const h = historyRef.current;
      setProject(p);
      projectRef.current = p;
      setLastProject(p.id);
      if (!c || !h) return;
      h.runAsOne(() => {
        if (p.canvas) {
          c.loadFromJSON(p.canvas, () => {
            c.backgroundColor = p.page.background;
            c.renderAll();
            h.reset();
            setCanvasVersion((v) => v + 1);
          });
        } else {
          c.clear();
          c.backgroundColor = p.page.background;
          c.requestRenderAll();
          h.reset();
        }
      });
      c.discardActiveObject();
      setSelection([]);
      setSaveStatus('saved');
      notify(`پروژه «${p.name}» باز شد`);
    },
    [notify],
  );

  const openProject = useCallback(
    (id: string) => {
      const p = getProject(id);
      if (p) loadProjectInto(p);
      else notify('پروژه پیدا نشد', 'err');
    },
    [loadProjectInto, notify],
  );

  const renameProjectLocal = useCallback((name: string) => {
    setProject((prev) => ({ ...prev, name: name || prev.name }));
    markDirty();
  }, [markDirty]);

  /* ── اعمال قالب ─────────────────────────────────── */
  const applyTemplate = useCallback(
    (t: TemplateDef) => {
      const c = canvasRef.current;
      const h = historyRef.current;
      if (!c || !h) return;
      h.runAsOne(() => {
        c.clear();
        t.build(c);
        c.requestRenderAll();
      });
      c.discardActiveObject();
      setSelection([]);
      // هم‌راستا کردن رنگ پس‌زمینهٔ صفحه با قالب
      const bg = (c.backgroundColor as string) || '#FFFFFF';
      setProject((prev) => ({
        ...prev,
        page: { ...prev.page, background: bg },
        category:
          t.category === 'grade' || t.category === 'subject'
            ? 'worksheet'
            : t.category === 'frame'
              ? 'frame'
              : t.category === 'poster' || t.category === 'wall'
                ? 'poster'
                : t.category === 'stationery'
                  ? 'stationery'
                  : 'other',
      }));
      markDirty();
      notify(`قالب «${t.name}» اعمال شد`);
    },
    [markDirty, notify],
  );

  const updatePage = useCallback(
    (patch: Partial<PageSetup>) => {
      setProject((prev) => ({ ...prev, page: { ...prev.page, ...patch } }));
      markDirty();
    },
    [markDirty],
  );

  const addImageObject = useCallback(
    (dataUrl: string, name = 'تصویر') => {
      const c = canvasRef.current;
      if (!c) return;
      fabric.Image.fromURL(dataUrl, (img) => {
        const maxW = c.getWidth() * 0.5;
        if ((img.width ?? 0) > maxW) img.scaleToWidth(maxW);
        img.set({
          left: c.getWidth() / 2,
          top: c.getHeight() / 2,
          originX: 'center',
          originY: 'center',
          name,
          borderColor: '#9B6FD8',
          cornerColor: '#7C4EC2',
          cornerStyle: 'circle',
        });
        c.add(img);
        c.setActiveObject(img);
        c.requestRenderAll();
        setTool('select');
        notify('تصویر به صفحه اضافه شد');
      });
    },
    [notify],
  );

  /* ── ذخیرهٔ هنگام خروج ──────────────────────────── */
  useEffect(() => {
    const onBeforeUnload = () => {
      if (saveStatus === 'dirty') saveNow();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        const c = canvasRef.current;
        if (c) {
          const json = JSON.stringify(c.toJSON(SERIALIZE_PROPS));
          saveProject({ ...projectRef.current, canvas: json });
        }
      }
    };
  }, [saveNow, saveStatus]);

  /* ── زوم سریع ───────────────────────────────────── */
  const fitZoom = useCallback(() => {
    const box = workspaceRef.current?.getBoundingClientRect();
    const p = projectRef.current.page;
    if (!box) return;
    const z = Math.min((box.width - 90) / p.width, (box.height - 90) / p.height, 1);
    setZoom(Math.max(0.2, Math.round(z * 100) / 100));
  }, []);

  const ctxValue = useMemo<StudioContext>(
    () => ({
      canvas,
      history,
      page: project.page,
      updatePage,
      tool,
      setTool,
      penColor,
      setPenColor,
      penWidth,
      setPenWidth,
      selection,
      refreshSelection: () => setSelection(canvasRef.current?.getActiveObjects() ?? []),
      commit,
      saveNow,
      notify,
      openPanel,
      setOpenPanel,
      applyTemplate,
      project,
      renameProjectLocal,
      openProject,
      canvasVersion,
      zoom,
      setZoom,
      addImageObject,
    }),
    [
      canvas,
      history,
      project,
      updatePage,
      tool,
      penColor,
      penWidth,
      selection,
      commit,
      saveNow,
      notify,
      openPanel,
      applyTemplate,
      renameProjectLocal,
      openProject,
      canvasVersion,
      zoom,
      addImageObject,
    ],
  );

  const saveLabel =
    saveStatus === 'saved' ? 'ذخیره شد' : saveStatus === 'saving' ? 'در حال ذخیره…' : 'ذخیره نشده';

  return (
    <Ctx.Provider value={ctxValue}>
      <div className="h-full flex flex-col bg-lilac-50 overflow-hidden">
        {/* ── نوار بالا ── */}
        <header className="h-16 shrink-0 bg-white border-b border-lilac-100 flex items-center gap-2 sm:gap-3 px-3 sm:px-4 z-30 shadow-[0_1px_0_rgba(20,18,26,.04)]">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-lilac-500 to-lilac-700 text-white flex items-center justify-center font-black font-display shadow-soft">
              J
            </div>
            <div className="hidden sm:block leading-none">
              <div className="font-black text-sm font-display tracking-wide">JAHANGIRI STUDIO</div>
              <div className="text-[10px] text-ink/45 mt-0.5">استودیو جهانگیری</div>
            </div>
          </div>

          <div className="h-8 w-px bg-lilac-100 hidden sm:block" />

          <input
            className="min-w-0 flex-1 sm:flex-none sm:w-52 rounded-xl bg-transparent hover:bg-lilac-50 focus:bg-lilac-50 px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-lilac-200 transition"
            value={project.name}
            onChange={(e) => renameProjectLocal(e.target.value)}
            title="نام پروژه"
            aria-label="نام پروژه"
          />

          <div
            className={`hidden md:flex items-center gap-1.5 text-xs font-bold rounded-full px-3 py-1.5 ${
              saveStatus === 'saved'
                ? 'bg-emerald-50 text-emerald-700'
                : saveStatus === 'saving'
                  ? 'bg-lilac-100 text-lilac-700'
                  : 'bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                saveStatus === 'saved' ? 'bg-emerald-500' : saveStatus === 'saving' ? 'bg-lilac-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            {saveLabel}
          </div>

          <div className="flex-1" />

          <button
            className="btn btn-ghost !px-2.5"
            title="بازگردانی (Ctrl+Z)"
            onClick={() => history?.undo()}
            disabled={!historyState.canUndo}
          >
            <Undo2 className="w-4.5 h-4.5" />
          </button>
          <button
            className="btn btn-ghost !px-2.5"
            title="بازانجام (Ctrl+Shift+Z)"
            onClick={() => history?.redo()}
            disabled={!historyState.canRedo}
          >
            <Redo2 className="w-4.5 h-4.5" />
          </button>

          <div className="h-8 w-px bg-lilac-100" />

          <button className="btn btn-soft !px-3" title="پروژه‌ها" onClick={() => setShowProjects(true)}>
            <FolderOpen className="w-4 h-4" />
            <span className="hidden lg:inline">پروژه‌ها</span>
          </button>
          <button className="btn btn-soft !px-3" title="ذخیرهٔ دستی" onClick={saveNow}>
            <Save className="w-4 h-4" />
            <span className="hidden xl:inline">ذخیره</span>
          </button>
          <button className="btn btn-primary !px-3" title="خروجی و چاپ" onClick={() => setShowExport(true)}>
            <Download className="w-4 h-4" />
            <span className="hidden lg:inline">خروجی</span>
          </button>
          <button
            className="btn btn-ghost !px-2.5 hidden sm:inline-flex disabled:opacity-60"
            title="چاپ مستقیم"
            onClick={() => void directPrint()}
            disabled={printing}
          >
            {printing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
          </button>
          {onMenu && (
            <button className="btn btn-soft !px-2.5" title="منو" onClick={onMenu}>
              <MenuIcon className="w-4 h-4" />
              <span className="hidden lg:inline">منو</span>
            </button>
          )}
          <button className="btn btn-danger !px-2.5" title="خروج از حساب" onClick={onLogout}>
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        {/* ── بدنه ── */}
        <div className="flex-1 flex min-h-0 relative">
          {/* ریل ابزار (راست) */}
          <ToolRail />

          {/* ستون پنل */}
          <aside className="hidden lg:flex flex-col w-[330px] shrink-0 bg-white border-e border-lilac-100 min-h-0">
            <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-4">
              {selection.length > 0 && <PropertiesPanel />}
              {openPanel && (
                <div key={openPanel} className="space-y-4 animate-fade-in">
                  <PanelHeader title={`پنل ${panelTitle(openPanel)}`} onClose={() => setOpenPanel(null)} />
                  <PanelBody />
                </div>
              )}
              {!selection.length && !openPanel && <StartHints />}
            </div>
          </aside>

          {/* فضای کاری */}
          <main ref={workspaceRef} className="flex-1 relative min-w-0">
            <EditorCanvas
              page={project.page}
              tool={tool}
              zoom={zoom}
              onZoomChange={setZoom}
              penColor={penColor}
              penWidth={penWidth}
              onReady={handleReady}
              onSelectionChange={handleSelectionChange}
              onHistoryChange={handleHistoryChange}
              onDirty={handleDirty}
              onToolDone={handleToolDone}
              onPasteImage={(url) => addImageObject(url, 'تصویر چسبانده‌شده')}
              onEscape={() => {
                setTool('select');
                setOpenPanel(null);
                canvasRef.current?.discardActiveObject();
                canvasRef.current?.requestRenderAll();
                setSelection([]);
              }}
            />

            {/* کنترل زوم */}
            <div className="absolute bottom-4 start-4 flex items-center gap-1 bg-white/95 backdrop-blur rounded-2xl shadow-pop px-1.5 py-1.5 z-20 border border-lilac-100">
              <button className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => setZoom(Math.max(0.2, zoom - 0.1))}>
                −
              </button>
              <button className="btn btn-ghost !px-2 !py-1.5 text-xs min-w-[52px]" onClick={fitZoom} title="جا‌خوردن در صفحه">
                {Math.round(zoom * 100)}%
              </button>
              <button className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => setZoom(Math.min(4, zoom + 0.1))}>
                +
              </button>
              <div className="w-px h-5 bg-lilac-100 mx-0.5" />
              <button className="btn btn-ghost !px-2 !py-1.5 text-xs" onClick={() => setZoom(1)}>
                ۱۰۰٪
              </button>
            </div>

            {/* وضعیت ابزار */}
            {tool !== 'select' && (
              <div className="absolute top-4 start-4 z-20 bg-ink text-white text-xs font-bold rounded-full px-4 py-2 shadow-pop animate-slide-up">
                {tool === 'text'
                  ? 'روی صفحه کلیک کنید تا متن اضافه شود'
                  : tool === 'draw'
                    ? 'با موس بکشید…'
                    : tool === 'erase'
                      ? 'روی عنصر مورد نظر کلیک کنید تا پاک شود'
                      : 'برای حرکت صفحه بکشید'}
              </div>
            )}
          </main>
        </div>

        {/* ── پنل موبایل (ویژگی‌ها + پنل با هم، یک شیت مرتب) ── */}
        <div className="lg:hidden">
          {(openPanel || selection.length > 0) && (
            <div
              className="fixed inset-0 top-16 bottom-16 bg-ink/25 backdrop-blur-[1px] z-30 animate-fade-in"
              onClick={() => {
                setOpenPanel(null);
                canvas?.discardActiveObject();
                canvas?.requestRenderAll();
                setSelection([]);
              }}
            />
          )}
          {(openPanel || selection.length > 0) && (
            <div className="fixed inset-x-0 bottom-16 max-h-[56vh] bg-white border-t border-lilac-100 shadow-pop rounded-t-3xl z-40 flex flex-col animate-slide-up">
              <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2 shrink-0 border-b border-lilac-50">
                <span className="section-title !mb-0">
                  {openPanel ? `پنل ${panelTitle(openPanel)}` : 'ویژگی‌های عنصر انتخابی'}
                </span>
                <button
                  className="btn btn-ghost !p-1.5"
                  onClick={() => {
                    setOpenPanel(null);
                    canvas?.discardActiveObject();
                    canvas?.requestRenderAll();
                    setSelection([]);
                  }}
                  aria-label="بستن"
                >
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-4">
                {selection.length > 0 && <PropertiesPanel />}
                {openPanel && (
                  <div key={openPanel} className="animate-fade-in">
                    <PanelBody />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── ریل موبایل ── */}
        <div
          className="lg:hidden min-h-16 shrink-0 bg-white/95 backdrop-blur border-t border-lilac-100 z-50 overflow-x-auto scroll-thin"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="flex items-center gap-1 px-2 h-full min-w-max">
            <ToolRail mobile />
          </div>
        </div>

        {/* ── دیالوگ‌ها ── */}
        {showProjects && <ProjectsDialog onClose={() => setShowProjects(false)} />}
        {showExport && <ExportDialog onClose={() => setShowExport(false)} />}

        {/* ── اعلان‌ها ── */}
        {toast && (
          <div
            className={`fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 text-sm font-bold rounded-2xl px-5 py-3 shadow-pop animate-slide-up ${
              toast.kind === 'ok' ? 'bg-ink text-white' : 'bg-red-600 text-white'
            }`}
            role="status"
          >
            {toast.msg}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

/* ───────────────── بدنهٔ پنل‌ها ───────────────── */

function PanelBody() {
  const { openPanel } = useStudio();
  switch (openPanel) {
    case 'text':
      return <TextPanel />;
    case 'shapes':
      return <ShapesPanel />;
    case 'draw':
      return <DrawPanel />;
    case 'clipart':
      return <ClipartPanel />;
    case 'templates':
      return <TemplatesPanel />;
    case 'page':
      return <PagePanel />;
    case 'smart':
      return <SmartPanel />;
    case 'layers':
      return <LayersPanel />;
    default:
      return null;
  }
}

export function panelTitle(id: PanelId): string {
  const map: Record<string, string> = {
    text: 'متن',
    shapes: 'شکل‌ها',
    draw: 'ترسیم',
    clipart: 'تصاویر و تزئینات',
    templates: 'قالب‌ها',
    page: 'صفحه',
    smart: 'ابزار هوشمند',
    layers: 'لایه‌ها',
  };
  return id ? map[id] : '';
}

function StartHints() {
  const { setOpenPanel } = useStudio();
  const hints: Array<[string, string, PanelId]> = [
    ['۲۷ قالب آماده', 'کاربرگ، پوستر، قاب، تقدیرنامه و نقشهٔ ذهنی — همه قابل ویرایش', 'templates'],
    ['شکل‌ها و متن', 'مربع، دایره، قلب، ستاره، فلش و متن فارسی', 'shapes'],
    ['ابزار هوشمند', 'پالت رنگ، چیدمان، پس‌زمینه و تولید خودکار قاب', 'smart'],
    ['خروجی چاپی', 'PDF با اندازهٔ واقعی، PNG باکیفیت و چاپ مستقیم', null],
  ];
  return (
    <div className="space-y-3">
      <p className="section-title">شروع کنید</p>
      {hints.map(([title, desc, panel]) => (
        <button
          key={title}
          onClick={() => panel && setOpenPanel(panel)}
          className="w-full text-start card p-4 hover:border-lilac-300 hover:shadow-pop transition group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-sm group-hover:text-lilac-700 transition">{title}</span>
            {panel && <FilePlus2 className="w-4 h-4 text-lilac-400 group-hover:text-lilac-600" />}
          </div>
          <p className="text-xs text-ink/50 mt-1 leading-relaxed">{desc}</p>
        </button>
      ))}
      <div className="card p-4 bg-lilac-50 border-lilac-200">
        <p className="text-xs text-ink/60 leading-6">
          💡 برای انتخاب چندگانه، <b>Shift + کلیک</b> کنید. میان‌برها: Ctrl+Z بازگردانی، Ctrl+D تکثیر، Ctrl+G گروه، Delete حذف.
        </p>
      </div>
    </div>
  );
}
