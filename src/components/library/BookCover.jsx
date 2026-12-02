import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { inkFor } from '../../utils/color.js';

export default function BookCover({ subject, index, menu, favourite }) {
  const n = String(index + 1).padStart(2, '0');
  return (
    <div className="book-wrap">
      <Link to={`/subject/${subject.id}`} className="book" style={{ '--c': subject.color, '--ink': inkFor(subject.color) }} aria-label={`Open ${subject.name}`}>
        <span className="book-id">No. {n}</span>
        <span className="book-initial" aria-hidden="true">{subject.name[0]}</span>
        <span className="book-title">{subject.name}</span>
        <span className="book-meta">{subject.folderCount} folders, {subject.fileCount} files</span>
      </Link>
      {favourite && <Star size={14} className="fav-mark" fill="currentColor" aria-label="Favourite" style={{ color: inkFor(subject.color) }} />}
      <div className="book-menu">{menu}</div>
    </div>
  );
}
