import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import FileList from '../components/library/FileList.jsx';
import FolderGrid from '../components/library/FolderGrid.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useSettings } from '../app/providers/ThemeProvider.jsx';

export default function FavouritesPage() {
  const { favourites, subjects, folders, files, isFav } = useLibrary();
  const { settings } = useSettings();
  const ids = (k) => new Set(favourites.map((f) => f[k]).filter(Boolean));
  const subs = subjects.filter((s) => ids('subject_id').has(s.id));
  const fol = folders.filter((f) => ids('folder_id').has(f.id));
  const fil = files.filter((f) => ids('file_id').has(f.id));
  const none = !subs.length && !fol.length && !fil.length;
  return (
    <>
      <h1 className="page-title">Favourites.</h1>
      <p className="page-sub">Pinned subjects, folders and files, synced across devices.</p>
      <div style={{ marginTop: 32 }}>
        {none && <EmptyState icon={Star} title="No favourites yet" text="Use the menu on any subject, folder or file to add it here." />}
        {subs.length > 0 && <><div className="section-label">Subjects</div><div className="grid">{subs.map((s) => <div key={s.id} className="card"><Link className="card-main" to={`/subject/${s.id}`}><div className="card-name" style={{ borderLeft: `3px solid ${s.color}`, paddingLeft: 10 }}>{s.name}</div></Link></div>)}</div></>}
        {fol.length > 0 && <><div className="section-label">Folders</div><FolderGrid folders={fol} view={settings.view} color="var(--accent)" isFav={isFav} /></>}
        {fil.length > 0 && <><div className="section-label">Files</div><FileList files={fil} view={settings.view} isFav={isFav} /></>}
      </div>
    </>
  );
}
