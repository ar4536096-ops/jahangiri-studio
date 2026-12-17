/** انواع دادهٔ مشترک JAHANGIRI STUDIO */

export type PageSizeId = 'A4-p' | 'A4-l' | 'A3-p' | 'A3-l' | 'A5-p' | 'A5-l' | 'custom';

export interface PageSetup {
  size: PageSizeId;
  /** عرض صفحه بر حسب پیکسل (مبنای ۹۶dpi) */
  width: number;
  /** ارتفاع صفحه بر حسب پیکسل */
  height: number;
  /** رنگ پس‌زمینه */
  background: string;
  /** حاشیهٔ امن چاپ (راهنما) — پیکسل */
  margin: number;
  showGrid: boolean;
  gridSize: number;
  showPrintArea: boolean;
}

export type ProjectCategory =
  | 'worksheet'
  | 'frame'
  | 'poster'
  | 'stationery'
  | 'exam'
  | 'other';

export interface ProjectMeta {
  id: string;
  name: string;
  category: ProjectCategory;
  createdAt: number;
  updatedAt: number;
}

export interface Project extends ProjectMeta {
  page: PageSetup;
  /** JSON کامل بوم طراحی (fabric) */
  canvas: string;
}

export type ToolId =
  | 'select'
  | 'pan'
  | 'text'
  | 'draw'
  | 'erase';

export interface Palette {
  id: string;
  name: string;
  colors: string[];
}
