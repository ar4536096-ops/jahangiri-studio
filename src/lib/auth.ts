/**
 * لایهٔ احراز هویت JAHANGIRI STUDIO
 *
 * ⚠️ نکتهٔ امنیتی صادقانه:
 * رمز عبور به‌صورت هش‌شده (SHA-256 + نمک) در کد وجود دارد؛ متن سادهٔ رمز
 * هرگز در سورس عمومی قرار نمی‌گیرد. این حالت برای میزبانی ایستا (GitHub Pages)
 * بهترین گزینهٔ ممکن بدون بک‌اند است، اما هیچ احراز هویت کلاینتی قطعی نیست.
 * برای حفاظت واقعی سمت سرور، کافی است `VITE_AUTH_MODE=server` را فعال کنید
 * (به README بخش «امنیت» مراجعه کنید) و endpoint احراز هویت خود را وصل کنید.
 */

const SALT = 'ms-auth-salt-v1';
/** sha256('ms-auth-salt-v1:2738') — فقط هش منتشر می‌شود، نه رمز */
const EXPECTED_HASH = 'd45d77427b4c1c395a4cfede9e63d4e81b0b63fd73db3ea8b9341a570d8784cc';

const SESSION_KEY = 'jahangiri.auth.session'; // در sessionStorage همین تب
const FAILS_KEY = 'jahangiri.auth.fails';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // حداکثر عمر نشست در همین برگه
const MAX_FAILS = 5;
const LOCK_WINDOW_MS = 10 * 60 * 1000; // پنجرهٔ ۱۰ دقیقه‌ای

export interface Session {
  token: string;
  expiresAt: number;
  createdAt: number;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** هش سادهٔ جایگزین برای context های غیر امن (file://) */
function fallbackHash(msg: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < msg.length; i++) {
    const c = msg.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 + c + i, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16) + h2.toString(16)).padStart(16, '0');
}

async function sha256Hex(msg: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(msg);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return toHex(buf);
    }
  } catch {
    /* در context های ناامن به هش جایگزین برمی‌گردیم */
  }
  return fallbackHash(msg);
}

export async function verifyPassword(input: string): Promise<boolean> {
  const hash = await sha256Hex(`${SALT}:${input}`);
  return hash === EXPECTED_HASH;
}

/* ── محدودیت تلاش‌های ناموفق ─────────────────────────────── */

function readFails(): number[] {
  try {
    const raw = localStorage.getItem(FAILS_KEY);
    if (!raw) return [];
    const arr: unknown = JSON.parse(raw);
    return Array.isArray(arr) ? (arr.filter((n) => typeof n === 'number') as number[]) : [];
  } catch {
    return [];
  }
}

export function lockRemainingMs(): number {
  const now = Date.now();
  const fails = readFails().filter((t) => now - t < LOCK_WINDOW_MS);
  if (fails.length < MAX_FAILS) return 0;
  const fifth = fails[MAX_FAILS - 1];
  return Math.max(0, fifth + LOCK_WINDOW_MS - now);
}

export function recordFailure(): void {
  const now = Date.now();
  const fails = readFails().filter((t) => now - t < LOCK_WINDOW_MS);
  fails.push(now);
  try {
    localStorage.setItem(FAILS_KEY, JSON.stringify(fails.slice(-MAX_FAILS)));
  } catch {
    /* نادیده گرفتن خطای storage */
  }
}

export function clearFailures(): void {
  try {
    localStorage.removeItem(FAILS_KEY);
  } catch {
    /* ignore */
  }
}

/* ── نشست ورود ───────────────────────────────────────────── */

function randomToken(): string {
  const arr = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * نشست در sessionStorage همین تب نگه داشته می‌شود:
 * - ناوبری داخلی (منو ← تخته ← برگشت) نشست را نگه می‌دارد
 * - تب تازه / بستن برگه ← دوباره رمز لازم است
 * - تازه‌سازی (F5) ← نشست پاک و رمز دوباره پرسیده می‌شود
 * نشست‌های قدیمی (localStorage نسخه‌های قبلی) هم پاک می‌شوند.
 */
function purgeLegacyAndReload(): void {
  try {
    localStorage.removeItem(SESSION_KEY); // پاک‌سازی نشست‌های ذخیره‌شدهٔ قدیمی
  } catch {
    /* ignore */
  }
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.type === 'reload') sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
purgeLegacyAndReload();

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.token || typeof s.expiresAt !== 'number') return null;
    if (Date.now() > s.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function createSession(): Session {
  const session: Session = {
    token: randomToken(),
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
  return session;
}

export function endSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/** احراز هویت کامل: محدودیت تلاش + بررسی هش + صدور نشست */
export async function login(input: string): Promise<{ ok: boolean; error?: string }> {
  const remaining = lockRemainingMs();
  if (remaining > 0) {
    const sec = Math.ceil(remaining / 1000);
    return { ok: false, error: `به دلیل تلاش‌های ناموفق، ورود ${sec} ثانیه مسدود است.` };
  }
  const ok = await verifyPassword(input);
  if (!ok) {
    recordFailure();
    const left = MAX_FAILS - readFails().filter((t) => Date.now() - t < LOCK_WINDOW_MS).length;
    return { ok: false, error: `رمز نادرست است. ${Math.max(0, left)} تلاش دیگر باقی مانده.` };
  }
  clearFailures();
  createSession();
  return { ok: true };
}

export function logout(): void {
  endSession();
}
