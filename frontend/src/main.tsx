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
              ? 'bg-slate-900 border border-slate-800 text-slate-100'
              : 'bg-white border border-slate-200 text-slate-900 shadow-lg',
          title: theme === 'dark' ? 'text-slate-100 font-medium' : 'text-slate-900 font-medium',
          description: theme === 'dark' ? 'text-slate-400' : 'text-slate-600',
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
