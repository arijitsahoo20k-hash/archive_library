import { useNavigate } from 'react-router-dom';
import Modal from '../common/Modal.jsx';
import SearchPanel from './SearchPanel.jsx';

export default function GlobalSearch({ open, onClose }) {
  const navigate = useNavigate();
  return (
    <Modal open={open} onClose={onClose} title="Search" width={580}>
      {open && <SearchPanel autoFocus onNavigate={(to) => { onClose(); navigate(to); }} />}
    </Modal>
  );
}
