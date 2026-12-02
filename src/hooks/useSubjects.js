import { useMemo } from 'react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import { byOrder } from '../utils/folderTree.js';
export function useSubjects() {
  const { subjects, folders, files } = useLibrary();
  return useMemo(() => [...subjects].sort(byOrder).map((s) => ({
    ...s,
    folderCount: folders.filter((f) => f.subject_id === s.id).length,
    fileCount: files.filter((f) => f.subject_id === s.id).length
  })), [subjects, folders, files]);
}
