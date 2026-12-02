import { BrowserRouter } from 'react-router-dom';
import AuthProvider from './providers/AuthProvider.jsx';
import ThemeProvider from './providers/ThemeProvider.jsx';
import ToastProvider from '../components/common/Toast.jsx';
import ErrorBoundary from '../components/common/ErrorBoundary.jsx';
import AppRoutes from './router.jsx';
import { isConfigured } from '../services/supabase.js';

function ConfigError() {
  return (
    <div className="center-screen">
      <div style={{ maxWidth: 520 }}>
        <h1 className="page-title" style={{ fontSize: '2.6rem' }}>Setup needed.</h1>
        <p className="page-sub" style={{ margin: '10px auto' }}>
          VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are missing. Copy .env.example to .env, fill both in, then restart the dev server
          (or set them in your host and rebuild).
        </p>
      </div>
    </div>
  );
}

export default function App() {
  if (!isConfigured) return <ConfigError />;
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider><AppRoutes /></AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
