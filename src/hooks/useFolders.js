import { useMemo } from 'react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import { byOrder } from '../utils/folderTree.js';
export function useFolders(subjectId, parentId = null) {
  const { folders } = useLibrary();
  return useMemo(() => folders.filter((f) => f.subject_id === subjectId && (f.parent_folder_id || null) === (parentId || null)).sort(byOrder), [folders, subjectId, parentId]);
}
