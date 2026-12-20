// انواع دادهٔ پیام‌رسان جهانگیری

export interface PollOption {
  id: string;
  text: string;
  votes: string[];
}

export interface Msg {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  kind: 'text' | 'sticker' | 'image' | 'file' | 'poll';
  text?: string;
  sticker?: string;
  image?: string;
  poll?: { q: string; options: PollOption[]; closed: boolean };
  ts: number;
  fileName?: string;
  fileMime?: string;
  fileSize?: number;
  /** payload فایل (dataURL) */
  data?: string;
  edited?: boolean;
  deleted?: boolean;
  reactions?: Record<string, string[]>;
}

export interface Profile {
  id: string;
  name: string;
  emoji: string;
  color: string;
  bio: string;
}

export interface Settings {
  sound: boolean;
  ticks: boolean;
  saveLocal: boolean;
  accent: string;
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  ticks: true,
  saveLocal: true,
  accent: '#22d3ee',
};

export const AVATAR_EMOJIS = ['😀', '😎', '🤓', '🦊', '🐱', '🐶', '🦁', '🐼', '🚀', '⭐', '🔥', '💯', '🎓', '📚', '🎯', '👑'];
export const AVATAR_COLORS = ['#2563eb', '#10b981', '#a855f7', '#ec4899', '#f59e0b', '#ef4444', '#0ea5e9', '#64748b'];
export const ACCENT_COLORS = ['#22d3ee', '#2563eb', '#10b981', '#a855f7', '#ec4899', '#f59e0b', '#ef4444'];

export const PROFILE_KEY = 'jahan.msg.profile';
export const SETTINGS_KEY = 'jahan.msg.settings';

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    if (p && p.id && p.name) return p;
  } catch {
    /* خراب */
  }
  return null;
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    /* مهم نیست */
  }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    /* مهم نیست */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* مهم نیست */
  }
}

export function newId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** کد اتاق: ۷ حرف بدون حروف گیج‌کننده (I,O,0,1) */
export function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 7; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function validRoomCode(raw: string): string | null {
  const c = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(c) ? c : null;
}
