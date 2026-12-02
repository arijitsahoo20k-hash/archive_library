import { useEffect, useState } from 'react';
import Modal from '../common/Modal.jsx';
import { SUBJECT_COLORS } from '../../utils/constants.js';
import { friendlyError } from '../../utils/errors.js';

// Used for both "Add subject" and "Edit subject".
export default function CreateSubjectModal({ open, onClose, subject, onSubmit }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setName(subject?.name || ''); setColor(subject?.color || SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)]); setDescription(subject?.description || ''); setError(''); }
  }, [open, subject]);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Give the subject a name.');
    setBusy(true); setError('');
    try { await onSubmit({ name, color, description }); onClose(); }
    catch (err) { setError(friendlyError(err)); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={subject ? 'Edit subject' : 'New subject'}>
      <form className="modal-body" onSubmit={submit}>
        <label className="field">Name<input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Biology" /></label>
        <div className="field" role="radiogroup" aria-label="Cover colour">
          Cover colour
          <div className="swatches">
            {SUBJECT_COLORS.map((c) => <button type="button" key={c} role="radio" aria-checked={color === c} aria-label={c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />)}
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Custom colour" />
          </div>
        </div>
        <label className="field">Description (optional)<textarea value={description} maxLength={300} onChange={(e) => setDescription(e.target.value)} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>{subject ? 'Save changes' : 'Create subject'}</button>
        </div>
      </form>
    </Modal>
  );
}
