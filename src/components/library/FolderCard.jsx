import { Link } from 'react-router-dom';
import { Folder, Star } from 'lucide-react';
import Dropdown from '../common/Dropdown.jsx';

export default function FolderCard({ folder, color, menu, count, selecting, selected, onSelect, favourite }) {
  const inner = (
    <>
      <Folder className="fold" size={24} strokeWidth={1.4} aria-hidden="true" />
      <div style={{ minWidth: 0 }}>
        <div className="card-name">{favourite && <Star size={12} fill="currentColor" aria-label="Favourite" style={{ marginRight: 4 }} />}{folder.name}</div>
        {count != null && <div className="card-sub">{count} items</div>}
      </div>
    </>
  );
  return (
    <div className={`card folder-card ${selected ? 'selected' : ''}`} style={{ '--c': color }}>
      {selecting && <input type="checkbox" className="card-check" checked={selected} onChange={() => onSelect(folder.id)} aria-label={`Select ${folder.name}`} />}
      {selecting
        ? <button type="button" className="card-main" style={{ width: '100%', background: 'none', border: 0, color: 'inherit', textAlign: 'left', paddingLeft: 40 }} onClick={() => onSelect(folder.id)}>{inner}</button>
        : <Link to={`/subject/${folder.subject_id}/folder/${folder.id}`} className="card-main">{inner}</Link>}
      {!selecting && menu && <div className="card-menu"><Dropdown label={`Actions for ${folder.name}`} items={menu} /></div>}
    </div>
  );
}
