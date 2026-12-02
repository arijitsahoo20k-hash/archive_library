import { useState } from 'react';
import { Plus, Pencil, Star, ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import BookCover from './BookCover.jsx';
import Dropdown from '../common/Dropdown.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import CreateSubjectModal from './CreateSubjectModal.jsx';
import Skeleton from '../common/Skeleton.jsx';
import { useSubjects } from '../../hooks/useSubjects.js';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { useToast } from '../common/Toast.jsx';
import { friendlyError } from '../../utils/errors.js';

export default function SubjectGrid() {
  const subjects = useSubjects();
  const { status, createSubject, updateSubject, reorderSubject, deleteSubject, toggleFavourite, isFav } = useLibrary();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | subject
  const [deleting, setDeleting] = useState(null);
  const run = (fn) => fn().catch((e) => toast.error(friendlyError(e)));

  if (status === 'loading') return <div className="shelf">{[0, 1, 2].map((i) => <Skeleton key={i} style={{ aspectRatio: '3 / 4.1' }} />)}</div>;

  return (
    <>
      <div className="shelf">
        {subjects.map((s, i) => (
          <BookCover key={s.id} subject={s} index={i} favourite={isFav('subject', s.id)} menu={
            <Dropdown label={`Actions for ${s.name}`} items={[
              { label: 'Edit name and colour', icon: Pencil, onClick: () => setEditing(s) },
              { label: isFav('subject', s.id) ? 'Remove favourite' : 'Favourite', icon: Star, onClick: () => run(() => toggleFavourite('subject', s.id)) },
              i > 0 && { label: 'Move earlier', icon: ArrowLeft, onClick: () => run(() => reorderSubject(s.id, -1)) },
              i < subjects.length - 1 && { label: 'Move later', icon: ArrowRight, onClick: () => run(() => reorderSubject(s.id, 1)) },
              { divider: true },
              { label: 'Delete', icon: Trash2, danger: true, onClick: () => setDeleting(s) }
            ]} />
          } />
        ))}
        <button type="button" className="book-add" onClick={() => setEditing('new')}><span><Plus size={26} strokeWidth={1.4} aria-hidden="true" /><br />Add subject</span></button>
      </div>
      <CreateSubjectModal open={Boolean(editing)} subject={editing === 'new' ? null : editing} onClose={() => setEditing(null)}
        onSubmit={(v) => editing === 'new' ? createSubject(v) : updateSubject(editing.id, { name: v.name.trim(), color: v.color, description: v.description?.trim() || null })} />
      <ConfirmDialog open={Boolean(deleting)} title={`Delete ${deleting?.name}?`} onClose={() => setDeleting(null)}
        message={deleting ? `This permanently deletes the subject, its ${deleting.folderCount} folders and ${deleting.fileCount} files, including the stored documents.` : ''}
        onConfirm={() => run(() => deleteSubject(deleting.id))} />
    </>
  );
}
