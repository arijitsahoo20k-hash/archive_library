import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } };
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title}>
      <p className="muted" style={{ marginTop: 0 }}>{message}</p>
      <div className="modal-actions">
        <button className="btn" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn danger solid" onClick={go} disabled={busy}>{busy ? 'Working' : confirmLabel}</button>
      </div>
    </Modal>
  );
}
