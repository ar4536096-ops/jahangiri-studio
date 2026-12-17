import { useState } from 'react';
import { getSession, logout } from './lib/auth';
import LoginPage from './auth/LoginPage';
import StudioPage from './studio/StudioPage';

/**
 * JAHANGIRI STUDIO — استودیو جهانگیری
 * دروازهٔ ورود → محیط طراحی
 */
export default function App() {
  const [authed, setAuthed] = useState<boolean>(() => !!getSession());

  const handleLogout = () => {
    logout();
    setAuthed(false);
  };

  return authed ? <StudioPage onLogout={handleLogout} /> : <LoginPage onLogin={() => setAuthed(true)} />;
}
