import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { friendlyError } from '../../utils/errors.js';

// Generic name prompt: create folder, rename folder, rename file.
export default function CreateFolderModal({ open, onClose, title, label = 'Name', initial = '', submitLabel = 'Save', onSubmit }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setName(initial); setError(''); } }, [open, initial]);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a name.');
    setBusy(true);
    try { await onSubmit(name.trim()); onClose(); } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form className="modal-body" onSubmit={submit}>
        <label className="field">{label}<input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>{submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}
