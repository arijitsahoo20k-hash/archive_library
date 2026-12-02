import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileX } from 'lucide-react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import { useReadingProgress } from '../hooks/useReadingProgress.js';
import PDFReader from '../components/reader/PDFReader.jsx';
import ImageViewer from '../components/reader/ImageViewer.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import LoadError from '../components/common/LoadError.jsx';

export default function ReaderPage() {
  const { fileId } = useParams();
  const { files, progress, status, error, retryLoad, markOpened } = useLibrary();
  const file = files.find((f) => f.id === fileId);
  const snap = useRef({ id: null, row: null });
  const save = useReadingProgress(fileId);

  // Snapshot the saved position once, so later syncs do not yank the page around.
  if (file && snap.current.id !== fileId) snap.current = { id: fileId, row: progress.find((p) => p.file_id === fileId) || null };
  const initial = snap.current.row;
  useEffect(() => { if (file) markOpened(fileId).catch(() => {}); }, [fileId, !!file]); // eslint-disable-line

  const backTo = file ? (file.folder_id ? `/subject/${file.subject_id}/folder/${file.folder_id}` : `/subject/${file.subject_id}`) : '/';
  const siblings = useMemo(() => file ? files.filter((f) => f.file_type === 'image' && f.subject_id === file.subject_id && (f.folder_id || null) === (file.folder_id || null)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })) : [], [files, file]);

  if (status === 'error') return <div className="center-screen"><LoadError error={error} onRetry={retryLoad} /></div>;
  if (status === 'loading') return <div className="center-screen muted" role="status">Loading</div>;
  if (!file) return <div className="center-screen"><EmptyState icon={FileX} title="This file is no longer available" text="It may have been deleted or moved on another device."><Link className="btn" to="/">Back to library</Link></EmptyState></div>;
  return file.file_type === 'pdf'
    ? <PDFReader key={file.id} file={file} initial={initial} backTo={backTo} onProgress={save} />
    : <ImageViewer key={file.id} file={file} siblings={siblings} backTo={backTo} />;
}
