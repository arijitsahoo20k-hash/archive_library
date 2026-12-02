import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Book, Folder, FileText, Image as ImageIcon } from 'lucide-react';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';

export default function SearchPanel({ autoFocus, onNavigate, initial = '' }) {
  const { subjects, folders, files } = useLibrary();
  const [q, setQ] = useState(initial);
  const term = useDebounce(q.trim().toLowerCase(), 200);

  const results = useMemo(() => {
    if (!term) return null;
    const has = (s) => s.toLowerCase().includes(term);
    const sub = new Map(subjects.map((s) => [s.id, s.name]));
    return {
      Subjects: subjects.filter((s) => has(s.name)).slice(0, 8).map((s) => ({ id: s.id, label: s.name, to: `/subject/${s.id}`, icon: Book, where: '' })),
      Folders: folders.filter((f) => has(f.name)).slice(0, 12).map((f) => ({ id: f.id, label: f.name, to: `/subject/${f.subject_id}/folder/${f.id}`, icon: Folder, where: sub.get(f.subject_id) })),
      Files: files.filter((f) => has(f.name)).slice(0, 20).map((f) => ({ id: f.id, label: f.name, to: `/read/${f.id}`, icon: f.file_type === 'pdf' ? FileText : ImageIcon, where: sub.get(f.subject_id) }))
    };
  }, [term, subjects, folders, files]);
  const total = results ? Object.values(results).reduce((n, l) => n + l.length, 0) : 0;

  return (
    <div>
      <div className="search-input">
        <Search size={18} strokeWidth={1.6} aria-hidden="true" />
        <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects, folders and files" aria-label="Search" />
      </div>
      {!results && <p className="muted">Type to search your whole library.</p>}
      {results && total === 0 && <p className="muted">Nothing matches "{q.trim()}". Try a shorter or different word.</p>}
      {results && Object.entries(results).map(([group, list]) => list.length > 0 && (
        <section key={group} className="result-group">
          <h3>{group}</h3>
          {list.map((r) => (
            <Link key={r.id} to={r.to} className="result" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate(r.to); } }}>
              <r.icon size={16} strokeWidth={1.6} aria-hidden="true" /><span className="card-name">{r.label}</span>{r.where && <small>{r.where}</small>}
            </Link>
          ))}
        </section>
      ))}
    </div>
  );
}
