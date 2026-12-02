import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import FileThumb from './FileThumb.jsx';
import Dropdown from '../common/Dropdown.jsx';
import { formatBytes, formatDate } from '../../utils/formatBytes.js';

export default function FileCard({ file, menu, selecting, selected, onSelect, favourite }) {
  const body = (
    <>
      <FileThumb file={file} />
      <div className="card-text">
        <div className="card-name" title={file.name}>{favourite && <Star size={12} fill="currentColor" aria-label="Favourite" style={{ marginRight: 4 }} />}{file.name}</div>
        <div className="card-sub"><span className="tag">{file.file_type === 'pdf' ? 'PDF' : 'Image'}</span>{formatBytes(file.file_size)} / {formatDate(file.updated_at)}</div>
      </div>
    </>
  );
  return (
    <div className={`card file-card ${selected ? 'selected' : ''}`}>
      {selecting && <input type="checkbox" className="card-check" checked={selected} onChange={() => onSelect(file.id)} aria-label={`Select ${file.name}`} />}
      {selecting
        ? <button type="button" className="card-main" style={{ width: '100%', background: 'none', border: 0, color: 'inherit', textAlign: 'left', paddingLeft: 38 }} onClick={() => onSelect(file.id)}>{body}</button>
        : <Link to={`/read/${file.id}`} className="card-main">{body}</Link>}
      {!selecting && menu && <div className="card-menu"><Dropdown label={`Actions for ${file.name}`} items={menu} /></div>}
    </div>
  );
}
