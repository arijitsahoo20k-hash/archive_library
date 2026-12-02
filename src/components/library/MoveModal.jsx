import { useEffect, useMemo, useState } from 'react';
import { Folder, Book } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { byOrder, descendantIds } from '../../utils/folderTree.js';
import { friendlyError } from '../../utils/errors.js';

// Pick a destination: a subject root or any folder (except the moved folders and their descendants).
export default function MoveModal({ open, onClose, folderIds = [], onMove }) {
  const { subjects, folders } = useLibrary();
  const [dest, setDest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setDest(null); setError(''); } }, [open]);

  const blocked = useMemo(() => {
    const s = new Set(folderIds);
    folderIds.forEach((id) => descendantIds(folders, id).forEach((d) => s.add(d)));
    return s;
  }, [folders, folderIds]);

  const rows = useMemo(() => {
    const out = [];
    [...subjects].sort(byOrder).forEach((s) => {
      out.push({ key: `s:${s.id}`, label: s.name, depth: 0, subjectId: s.id, folderId: null, icon: Book });
      const walk = (pid, depth) => folders.filter((f) => f.subject_id === s.id && (f.parent_folder_id || null) === pid).sort(byOrder).forEach((f) => {
        out.push({ key: `f:${f.id}`, label: f.name, depth, subjectId: s.id, folderId: f.id, icon: Folder, disabled: blocked.has(f.id) });
        walk(f.id, depth + 1);
      });
      walk(null, 1);
    });
    return out;
  }, [subjects, folders, blocked]);

  const go = async () => {
    setBusy(true); setError('');
    try { await onMove({ subjectId: dest.subjectId, folderId: dest.folderId, parentId: dest.folderId }); onClose(); }
    catch (e) { setError(friendlyError(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Move to" width={480}>
      <div className="modal-body">
        <div className="tree" role="listbox" aria-label="Destination">
          {rows.map((r) => (
            <button key={r.key} type="button" role="option" className="tree-row" disabled={r.disabled} aria-selected={dest?.key === r.key}
              style={{ paddingLeft: 10 + r.depth * 18 }} onClick={() => setDest(r)}>
              <r.icon size={16} strokeWidth={1.6} aria-hidden="true" />{r.label}
            </button>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={!dest || busy} onClick={go}>Move here</button>
        </div>
      </div>
    </Modal>
  );
}
