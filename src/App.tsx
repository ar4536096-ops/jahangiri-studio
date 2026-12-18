import { useState } from 'react';
import { getSession, logout } from './lib/auth';
import LoginPage from './auth/LoginPage';
import MenuPage from './menu/MenuPage';
import PhotoEditorPage from './editor/PhotoEditorPage';
import StudioPage from './studio/StudioPage';

type Stage = 'menu' | 'studio' | 'editor';

/**
 * JAHANGIRI STUDIO — استودیو جهانگیری
 * دروازهٔ رمز عبور → منوی اصلی (کامپیوتر / گوشی / ویرایش عکس) → محیط انتخابی
 */
export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getSession());
  const [stage, setStage] = useState<Stage>('menu');

  const handleLogout = () => {
    logout();
    setAuthed(false);
    setStage('menu');
  };

  const handleLogin = () => {
    setAuthed(true);
    setStage('menu');
  };

  if (!authed) return <LoginPage onLogin={handleLogin} />;
  if (stage === 'studio') return <StudioPage onLogout={handleLogout} onMenu={() => setStage('menu')} />;
  if (stage === 'editor') return <PhotoEditorPage onMenu={() => setStage('menu')} />;
  return (
    <MenuPage
      onComputer={() => setStage('studio')}
      onEditor={() => setStage('editor')}
      onLogout={handleLogout}
    />
  );
}
