import { useState } from 'react';
import { getSession, logout } from './lib/auth';
import LoginPage from './auth/LoginPage';
import MenuPage from './menu/MenuPage';
import PhotoEditorPage from './editor/PhotoEditorPage';
import HistoryPage from './history/HistoryPage';
import StudioPage from './studio/StudioPage';

type Stage = 'menu' | 'studio' | 'editor' | 'history';

/**
 * JAHANGIRI STUDIO — استودیو جهانگیری
 * دروازهٔ رمز عبور → منوی اصلی (کامپیوتر / گوشی / ویرایش عکس / تاریخچه‌ها) → محیط انتخابی
 */
export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getSession());
  const [stage, setStage] = useState<Stage>('menu');
  const [resumeId, setResumeId] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    setAuthed(false);
    setStage('menu');
    setResumeId(null);
  };

  const handleLogin = () => {
    setAuthed(true);
    setStage('menu');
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
      onLogout={handleLogout}
    />
  );
}
