import { useEffect, useState } from 'react';
import { useAuth } from '../app/providers/AuthProvider.jsx';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import { useSettings } from '../app/providers/ThemeProvider.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { getProfile, updateDisplayName, requestPasswordReset, signOut } from '../services/authService.js';
import { formatBytes, timeAgo } from '../utils/formatBytes.js';
import { friendlyError } from '../utils/errors.js';
import { APP_VERSION, MAX_FILE_SIZE } from '../utils/constants.js';
import { useOnline } from '../hooks/useOnline.js';

export default function SettingsPage() {
  const { user } = useAuth();
  const { files, sync, lastSynced } = useLibrary();
  const { settings, update } = useSettings();
  const toast = useToast();
  const online = useOnline();
  const [name, setName] = useState('');
  const [installEvt, setInstallEvt] = useState(null);

  useEffect(() => { getProfile(user.id).then((p) => setName(p?.display_name || '')).catch(() => {}); }, [user.id]);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  const run = (fn, ok) => fn().then(() => ok && toast.push(ok)).catch((e) => toast.error(friendlyError(e)));

  const total = files.reduce((n, f) => n + f.file_size, 0);
  const pdfs = files.filter((f) => f.file_type === 'pdf');
  return (
    <>
      <h1 className="page-title">Settings.</h1>

      <section className="settings-section" style={{ marginTop: 28 }}>
        <h2>Account</h2>
        <label className="field">Display name
          <span style={{ display: 'flex', gap: 8 }}>
            <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
            <button className="btn" onClick={() => run(() => updateDisplayName(user.id, name.trim()), 'Name saved')}>Save</button>
          </span>
        </label>
        <div className="field">Email<span style={{ color: 'var(--text)' }}>{user.email}</span></div>
        <div className="head-actions">
          <button className="btn" onClick={() => run(() => requestPasswordReset(user.email), 'Reset link sent to your email')}>Send password reset email</button>
          <button className="btn danger" onClick={() => signOut()}>Sign out</button>
        </div>
      </section>

      <section className="settings-section">
        <h2>Appearance</h2>
        <p className="muted" style={{ margin: 0 }}>Dark is the only theme. The scenic image always appears on the sign-in pages.</p>
        <div className="row-between">
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div className="bg-preview" aria-hidden="true" />
            <div><div>Scenic background in the app</div><div className="muted" style={{ fontSize: '0.85rem' }}>Off by default. Applies on this device.</div></div>
          </div>
          <input type="checkbox" className="switch" role="switch" aria-label="Use scenic background in the app" checked={settings.appBackground} onChange={(e) => update({ appBackground: e.target.checked })} />
        </div>
      </section>

      <section className="settings-section">
        <h2>Library</h2>
        <label className="field">Default view
          <select value={settings.view} onChange={(e) => update({ view: e.target.value })}><option value="grid">Grid</option><option value="list">List</option></select>
        </label>
        <label className="field">Sort files by
          <select value={settings.sort} onChange={(e) => update({ sort: e.target.value })}><option value="name">Name</option><option value="date">Date added</option><option value="size">Size</option></select>
        </label>
      </section>

      <section className="settings-section">
        <h2>Storage</h2>
        <div className="num">{formatBytes(total)} used across {files.length} files ({pdfs.length} PDFs, {files.length - pdfs.length} images)</div>
        <p className="muted" style={{ margin: 0 }}>Each file can be up to {formatBytes(MAX_FILE_SIZE)}. Your total allowance depends on your Supabase plan (1 GB on the free tier).</p>
      </section>

      <section className="settings-section">
        <h2>Application</h2>
        <div className="num muted">Version {APP_VERSION} / {online ? (sync === 'live' ? 'Live sync connected' : 'Reconnecting') : 'Offline'} / last synced {timeAgo(lastSynced)}</div>
        {installEvt
          ? <button className="btn primary" style={{ width: 'fit-content' }} onClick={() => { installEvt.prompt(); setInstallEvt(null); }}>Install Archive</button>
          : <p className="muted" style={{ margin: 0 }}>To install: in Chrome or Edge use the install icon in the address bar; on Android open the browser menu and choose Install app; on iOS use Share, then Add to Home Screen.</p>}
      </section>
    </>
  );
}
