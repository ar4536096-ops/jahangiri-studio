import { useState } from 'react';
import { getSession, logout } from './lib/auth';
import LoginPage from './auth/LoginPage';
import MenuPage from './menu/MenuPage';
import StudioPage from './studio/StudioPage';

/**
 * JAHANGIRI STUDIO — استودیو جهانگیری
 * دروازهٔ رمز عبور → منوی اصلی (نسخه کامپیوتر / نسخه گوشی) → محیط انتخابی
 */
export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getSession());
  const [inStudio, setInStudio] = useState(false);

  const handleLogout = () => {
    logout();
    setAuthed(false);
    setInStudio(false);
  };

  const handleLogin = () => {
    setAuthed(true);
    setInStudio(false);
  };

  if (!authed) return <LoginPage onLogin={handleLogin} />;
  if (inStudio) return <StudioPage onLogout={handleLogout} onMenu={() => setInStudio(false)} />;
  return <MenuPage onComputer={() => setInStudio(true)} onLogout={handleLogout} />;
}
