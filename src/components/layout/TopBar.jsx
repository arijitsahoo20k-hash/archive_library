import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Clock, Star, Settings, LogOut } from 'lucide-react';
import IconButton from '../common/IconButton.jsx';
import Dropdown from '../common/Dropdown.jsx';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { useOnline } from '../../hooks/useOnline.js';
import { signOut } from '../../services/authService.js';
import { timeAgo } from '../../utils/formatBytes.js';

function SyncBadge() {
  const { sync, lastSynced } = useLibrary();
  const online = useOnline();
  const live = online && sync === 'live';
  const text = !online ? 'Offline' : live ? 'Synced' : 'Reconnecting';
  return (
    <div className="sync-badge" title={`Last synced ${timeAgo(lastSynced)}`} role="status">
      <i className={`sync-dot ${live ? '' : 'warn'}`} /><span>{text}</span>
    </div>
  );
}

export default function TopBar({ onSearch }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const initial = (user.user_metadata?.display_name || user.email || '?')[0].toUpperCase();
  return (
    <header className="topbar">
      <Link to="/" className="wordmark" aria-label="Archive home"><i aria-hidden="true" />Archive</Link>
      <nav className="topbar-actions" aria-label="Quick links">
        <SyncBadge />
        <IconButton icon={Search} label="Search (Ctrl+K)" onClick={onSearch} />
        <NavLink to="/recent" className="icon-btn hide-sm" aria-label="Recent" title="Recent"><Clock size={18} strokeWidth={1.6} /></NavLink>
        <NavLink to="/favourites" className="icon-btn hide-sm" aria-label="Favourites" title="Favourites"><Star size={18} strokeWidth={1.6} /></NavLink>
        <NavLink to="/settings" className="icon-btn hide-sm" aria-label="Settings" title="Settings"><Settings size={18} strokeWidth={1.6} /></NavLink>
        <Dropdown label="Account" trigger={<span className="avatar">{initial}</span>} items={[
          { label: 'Settings', icon: Settings, onClick: () => navigate('/settings') },
          { divider: true },
          { label: 'Sign out', icon: LogOut, onClick: () => signOut() }
        ]} />
      </nav>
    </header>
  );
}
