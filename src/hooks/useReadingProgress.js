import { useCallback, useEffect, useRef } from 'react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';

// Debounced, flushed on unmount / tab hide so the last page is never lost.
export function useReadingProgress(fileId) {
  const { saveProgress } = useLibrary();
  const pending = useRef(null);
  const timer = useRef(null);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current) { const p = pending.current; pending.current = null; saveProgress(fileId, p).catch(() => {}); }
  }, [fileId, saveProgress]);

  const save = useCallback((page, zoom) => {
    pending.current = { page, zoom };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 1500);
  }, [flush]);

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [flush]);

  return save;
}
