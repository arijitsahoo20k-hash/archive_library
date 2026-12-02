import { useState } from 'react';
import { ChevronDown, ChevronUp, X, RotateCcw, Check } from 'lucide-react';
import IconButton from '../common/IconButton.jsx';
import UploadProgress from './UploadProgress.jsx';
import { useLibrary, useUploadItems } from '../../app/providers/LibraryProvider.jsx';

export default function UploadQueue() {
  const { uploadApi } = useLibrary();
  const { items } = useUploadItems();
  const { cancel, retry, clearFinished } = uploadApi;
  const [collapsed, setCollapsed] = useState(false);
  if (!items.length) return null;
  const isActive = (i) => ['queued', 'uploading', 'pending'].includes(i.status);
  const active = items.filter(isActive).length;
  const done = items.filter((i) => i.status === 'done').length;
  return (
    <aside className="uploads" aria-label="Uploads">
      <header>
        <span className="num">{active ? `Uploading ${active} of ${items.length}` : `${done} uploaded`}</span>
        <span>
          {!active && <button className="btn" style={{ minHeight: 28, padding: '0 10px', marginRight: 4 }} onClick={clearFinished}>Clear</button>}
          <IconButton icon={collapsed ? ChevronUp : ChevronDown} label={collapsed ? 'Expand' : 'Collapse'} onClick={() => setCollapsed((c) => !c)} />
        </span>
      </header>
      {!collapsed && (
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <span className="card-name" title={i.name}>{i.name}</span>
              <span style={{ display: 'flex', gap: 2 }}>
                {i.status === 'done' && <Check size={16} aria-label="Done" style={{ color: 'var(--ok)' }} />}
                {isActive(i) && <IconButton icon={X} size={16} label={`Cancel ${i.name}`} onClick={() => cancel(i.id)} style={{ width: 28, height: 28 }} />}
                {['error', 'cancelled'].includes(i.status) && !i.fatal && <IconButton icon={RotateCcw} size={16} label={`Retry ${i.name}`} onClick={() => retry(i.id)} style={{ width: 28, height: 28 }} />}
              </span>
              {isActive(i) && <UploadProgress value={i.progress} />}
              {i.status === 'cancelled' && <span className="err muted">Cancelled</span>}
              {i.status === 'error' && <span className="err" role="alert">{i.error}</span>}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
