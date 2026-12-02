import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import TopBar from './TopBar.jsx';
import SecondaryNav from './SecondaryNav.jsx';
import MobileNavigation from './MobileNavigation.jsx';
import GlobalSearch from '../search/GlobalSearch.jsx';
import UploadQueue from '../upload/UploadQueue.jsx';
import { useSettings } from '../../app/providers/ThemeProvider.jsx';
import { useOnline } from '../../hooks/useOnline.js';
import { useLibrary, useUploadItems } from '../../app/providers/LibraryProvider.jsx';
import LoadError from '../common/LoadError.jsx';

export default function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { settings } = useSettings();
  const online = useOnline();
  const { status, error, retryLoad } = useLibrary();
  const { active } = useUploadItems();
  const [update, setUpdate] = useState(() => Boolean(window.__archiveUpdate));
  useEffect(() => {
    const on = () => setUpdate(true);
    window.addEventListener('archive:update', on);
    return () => window.removeEventListener('archive:update', on);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="shell">
      {settings.appBackground && <div className="app-bg-image" aria-hidden="true" />}
      <TopBar onSearch={() => setSearchOpen(true)} />
      <SecondaryNav />
      {!online && <div className="banner" role="alert">You are offline. Changes cannot be saved or synced until you reconnect.</div>}
      {update && (
        <div className="banner" role="status">
          A new version of Archive is ready.{' '}
          <button className="btn" style={{ minHeight: 28, padding: '0 10px' }} disabled={active} onClick={() => window.__archiveUpdate?.()}>{active ? 'Finish uploads first' : 'Refresh now'}</button>
        </div>
      )}
      <main className="content">{status === 'error' ? <LoadError error={error} onRetry={retryLoad} /> : <Outlet />}</main>
      <MobileNavigation onSearch={() => setSearchOpen(true)} />
      <UploadQueue />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
