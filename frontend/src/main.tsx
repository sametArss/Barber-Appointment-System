import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'sonner';
import 'leaflet/dist/leaflet.css';
import { useThemeStore } from '@/store/useThemeStore';
import App from './App';
import './index.css';

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

const ThemeAwareToaster = () => {
  const theme = useThemeStore((s) => s.theme);
  return (
    <Toaster
      theme={theme}
      position="top-right"
      richColors
      toastOptions={{
        classNames: {
          toast:
            theme === 'dark'
              ? 'bg-[#18181B] border border-slate-800 text-slate-100'
              : 'bg-white border border-[#E4E4E7] text-[#18181B] shadow-lg',
          title: theme === 'dark' ? 'text-slate-100 font-medium' : 'text-[#18181B] font-medium',
          description: theme === 'dark' ? 'text-zinc-400' : 'text-[#71717A]',
        },
      }}
    />
  );
};

const appTree = (
  <>
    <App />
    <ThemeAwareToaster />
  </>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {googleClientId ? (
      <GoogleOAuthProvider clientId={googleClientId}>{appTree}</GoogleOAuthProvider>
    ) : (
      appTree
    )}
  </StrictMode>,
);
