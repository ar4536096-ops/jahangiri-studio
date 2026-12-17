/** دیالوگ مدیریت پروژه‌ها — باز کردن، ایجاد، تکثیر، نام، حذف، ورود/خروج فایل */
import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteProject,
  downloadProjectFile,
  duplicateProject,
  getProject,
  listProjects,
  newProject,
  parseProjectFile,
  renameProject,
  saveProject,
} from '../../lib/storage';
import type { ProjectCategory } from '../../types';
import { useStudio } from '../StudioPage';

interface Props {
  onClose: () => void;
}

const CATEGORIES: Array<{ id: ProjectCategory | 'all'; label: string }> = [
  { id: 'all', label: 'همه' },
  { id: 'worksheet', label: 'کاربرگ' },
  { id: 'frame', label: 'قاب' },
  { id: 'poster', label: 'پوستر و دیواری' },
  { id: 'stationery', label: 'سربرگ و دعوت' },
  { id: 'exam', label: 'امتحان' },
  { id: 'other', label: 'سایر' },
];

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString('fa-IR', { year: 'numeric', month: 'short', day: 'numeric' });

export default function ProjectsDialog({ onClose }: Props) {
  const { openProject, notify, saveNow, project } = useStudio();
  const [cat, setCat] = useState<ProjectCategory | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const projects = useMemo(() => listProjects(), []);
  const visible = cat === 'all' ? projects : projects.filter((p) => p.category === cat);

  const open = (id: string) => {
    saveNow();
    openProject(id);
    onClose();
  };

  const createNew = () => {
    saveNow();
    const p = newProject(`پروژه جدید ${projects.length + 1}`);
    saveProject(p);
    openProject(p.id);
    onClose();
    notify('پروژهٔ جدید ساخته شد');
  };

  const doRename = (id: string) => {
    const res = renameProject(id, editName);
    if (res.ok) {
      notify('نام پروژه عوض شد');
      setEditingId(null);
    } else notify(res.error ?? 'خطا', 'err');
  };

  const doDelete = (id: string) => {
    const res = deleteProject(id);
    setConfirmDelete(null);
    if (res.ok) {
      notify('پروژه حذف شد');
      onClose();
    } else notify(res.error ?? 'خطا', 'err');
  };

  const doDuplicate = (id: string) => {
    const res = duplicateProject(id);
    if (res.ok) notify('پروژه تکثیر شد');
    else notify(res.error ?? 'خطا', 'err');
    onClose();
  };

  const importFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const p = parseProjectFile(String(reader.result));
        saveProject(p);
        notify(`پروژه «${p.name}» وارد شد`);
        onClose();
        setTimeout(() => openProject(p.id), 50);
      } catch (e) {
        notify(e instanceof Error ? e.message : 'فایل نامعتبر است', 'err');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div
        className="card w-full max-w-2xl max-h-[86vh] flex flex-col overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-lilac-100">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="w-5 h-5 text-lilac-600" />
            <h2 className="font-black">پروژه‌های من</h2>
            <span className="text-xs text-ink/40">({projects.length})</span>
          </div>
          <div className="flex gap-1.5">
            <button className="btn btn-primary !py-2 text-xs" onClick={createNew}>
              <FilePlus2 className="w-4 h-4" /> پروژه جدید
            </button>
            <button className="btn btn-soft !py-2 text-xs" onClick={() => importRef.current?.click()}>
              <Upload className="w-4 h-4" /> ورود فایل
            </button>
            <button className="btn btn-ghost !p-2" onClick={onClose} aria-label="بستن">
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importFile(f);
              e.target.value = '';
            }}
          />
        </div>

        <div className="px-5 pt-3 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={`text-[11px] font-bold rounded-full px-3 py-1.5 transition ${
                cat === c.id ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-800 hover:bg-lilac-200'
              }`}
              onClick={() => setCat(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-2.5">
          {visible.length === 0 && (
            <div className="text-center py-14">
              <p className="text-sm font-bold text-ink/50">پروژه‌ای در این دسته نیست</p>
              <button className="btn btn-primary mt-4 mx-auto" onClick={createNew}>
                <FilePlus2 className="w-4 h-4" /> ساخت پروژهٔ جدید
              </button>
            </div>
          )}
          {visible.map((p) => (
            <div
              key={p.id}
              className={`rounded-2xl border p-3.5 flex items-center gap-3 transition ${
                p.id === project.id ? 'border-lilac-500 bg-lilac-50' : 'border-lilac-100 bg-white hover:border-lilac-300'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-lilac-100 to-lilac-200 text-lilac-700 flex items-center justify-center shrink-0 font-black">
                {p.name.trim().charAt(0) || 'پ'}
              </div>

              <div className="flex-1 min-w-0">
                {editingId === p.id ? (
                  <div className="flex gap-1.5">
                    <input
                      className="input !py-1.5 text-sm"
                      value={editName}
                      autoFocus
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && doRename(p.id)}
                    />
                    <button className="btn btn-primary !py-1.5 text-xs" onClick={() => doRename(p.id)}>
                      ثبت
                    </button>
                  </div>
                ) : (
                  <button className="block text-start w-full" onClick={() => open(p.id)}>
                    <p className="text-sm font-black truncate hover:text-lilac-700">{p.name}</p>
                    <p className="text-[11px] text-ink/45 mt-0.5">
                      ویرایش: {fmtDate(p.updatedAt)} · ایجاد: {fmtDate(p.createdAt)}
                      {p.id === project.id && <span className="text-lilac-600 font-bold"> · پروژهٔ فعلی</span>}
                    </p>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button className="btn btn-ghost !p-2" title="باز کردن" onClick={() => open(p.id)}>
                  <FolderOpen className="w-4 h-4" />
                </button>
                <button
                  className="btn btn-ghost !p-2"
                  title="تغییر نام"
                  onClick={() => {
                    setEditingId(p.id);
                    setEditName(p.name);
                  }}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button className="btn btn-ghost !p-2" title="تکثیر" onClick={() => doDuplicate(p.id)}>
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  className="btn btn-ghost !p-2"
                  title="خروجی فایل پروژه"
                  onClick={() => {
                    const proj = getProject(p.id);
                    if (proj) downloadProjectFile(proj);
                  }}
                >
                  <Download className="w-4 h-4" />
                </button>
                {confirmDelete === p.id ? (
                  <button className="btn !py-1.5 !px-2.5 text-[11px] bg-red-600 text-white" onClick={() => doDelete(p.id)}>
                    حذف شود؟
                  </button>
                ) : (
                  <button className="btn btn-ghost !p-2 text-red-500" title="حذف" onClick={() => setConfirmDelete(p.id)}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-lilac-100 text-[11px] text-ink/45 leading-5">
          پروژه‌ها روی همین دستگاه ذخیره می‌شوند. برای انتقال به دستگاه دیگر، از «خروجی فایل» استفاده کنید و در مقصد «ورود
          فایل» بزنید.
        </div>
      </div>
    </div>
  );
}
