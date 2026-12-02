import { useMemo } from 'react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
export function useFiles(subjectId, folderId = null, sort = 'name') {
  const { files } = useLibrary();
  return useMemo(() => {
    const list = files.filter((f) => f.subject_id === subjectId && (f.folder_id || null) === (folderId || null));
    const cmp = { name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), date: (a, b) => b.created_at.localeCompare(a.created_at), size: (a, b) => b.file_size - a.file_size }[sort] || (() => 0);
    return list.sort(cmp);
  }, [files, subjectId, folderId, sort]);
}
