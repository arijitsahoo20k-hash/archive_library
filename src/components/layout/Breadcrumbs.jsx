import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { folderPath } from '../../utils/folderTree.js';

export default function Breadcrumbs({ subjectId, folderId }) {
  const { subjects, folders } = useLibrary();
  const subject = subjects.find((s) => s.id === subjectId);
  const path = folderId ? folderPath(folders, folderId) : [];
  const parts = [{ to: '/', label: 'Library' }];
  if (subject) parts.push({ to: `/subject/${subject.id}`, label: subject.name });
  path.forEach((f) => parts.push({ to: `/subject/${subjectId}/folder/${f.id}`, label: f.name }));
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {parts.map((p, i) => (
        <span key={p.to} style={{ display: 'contents' }}>
          {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
          {i === parts.length - 1 ? <span aria-current="page">{p.label}</span> : <Link to={p.to}>{p.label}</Link>}
        </span>
      ))}
    </nav>
  );
}
