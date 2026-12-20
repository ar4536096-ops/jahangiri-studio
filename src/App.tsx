import { useEffect, useState } from 'react';
import { getSession, logout } from './lib/auth';
import LoginPage from './auth/LoginPage';
import MenuPage from './menu/MenuPage';
import PhotoEditorPage from './editor/PhotoEditorPage';
import HistoryPage from './history/HistoryPage';
import VideoEditorPage from './video/VideoEditorPage';
import DesignStudioPage from './design/DesignStudioPage';
import ServicesPage from './services/ServicesPage';
import MessengerPage from './messenger/MessengerPage';
import StudioPage from './studio/StudioPage';

type Stage = 'menu' | 'studio' | 'editor' | 'history' | 'video' | 'design' | 'messenger' | 'services';

/**
 * JAHANGIRI STUDIO — استودیو جهانگیری
 * دروازهٔ رمز عبور → منوی اصلی (کامپیوتر / گوشی / ویرایش عکس / تاریخچه‌ها) → محیط انتخابی
 * نشست در sessionStorage همین تب است؛ هر بار باز کردن سایت (تب تازه/رفرش)، رمز دوباره لازم است.
 */
function readRoomParam(): string | null {
  try {
    const r = new URLSearchParams(window.location.search).get('room');
    return r && /^[A-Za-z0-9]{4,12}$/.test(r) ? r.toUpperCase() : null;
  } catch {
    return null;
  }
}

const ROOM_PARAM = readRoomParam();

export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getSession());
  const [stage, setStage] = useState<Stage>(() => (ROOM_PARAM ? 'messenger' : 'menu'));
  const [resumeId, setResumeId] = useState<string | null>(null);

  // اگر نشست (حداکثر ۱۲ ساعت) منقضی شد، خروج امن به صفحهٔ ورود
  useEffect(() => {
    if (!authed) return;
    const t = window.setInterval(() => {
      if (!getSession()) {
        setAuthed(false);
        setStage('menu');
        setResumeId(null);
      }
    }, 60_000);
    return () => window.clearInterval(t);
  }, [authed]);

  const handleLogout = () => {
    logout();
    setAuthed(false);
    setStage('menu');
    setResumeId(null);
  };

  const handleLogin = () => {
    setAuthed(true);
    setStage(ROOM_PARAM ? 'messenger' : 'menu');
  };

  if (!authed) return <LoginPage onLogin={handleLogin} />;
  if (stage === 'studio') return <StudioPage onLogout={handleLogout} onMenu={() => setStage('menu')} />;
  if (stage === 'editor')
    return (
      <PhotoEditorPage
        resumeId={resumeId}
        onResumeUsed={() => setResumeId(null)}
        onMenu={() => setStage('menu')}
      />
    );
  if (stage === 'video') return <VideoEditorPage onMenu={() => setStage('menu')} />;
  if (stage === 'design') return <DesignStudioPage onMenu={() => setStage('menu')} />;
  if (stage === 'services') return <ServicesPage onMenu={() => setStage('menu')} />;
  if (stage === 'messenger')
    return <MessengerPage onMenu={() => setStage('menu')} initialRoom={ROOM_PARAM} />;
  if (stage === 'history')
    return (
      <HistoryPage
        onMenu={() => setStage('menu')}
        onOpenStudio={() => setStage('studio')}
        onEditPhoto={(id) => {
          setResumeId(id);
          setStage('editor');
        }}
      />
    );
  return (
    <MenuPage
      onComputer={() => setStage('studio')}
      onEditor={() => setStage('editor')}
      onHistory={() => setStage('history')}
      onVideo={() => setStage('video')}
      onDesign={() => setStage('design')}
      onMessenger={() => setStage('messenger')}
      onServices={() => setStage('services')}
      onLogout={handleLogout}
    />
  );
}
