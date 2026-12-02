import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderPlus, Upload, CheckSquare, FolderInput, Trash2, X, FolderOpen, FileUp } from 'lucide-react';
import FolderGrid from './FolderGrid.jsx';
import FileList from './FileList.jsx';
import CreateFolderModal from './CreateFolderModal.jsx';
import MoveModal from './MoveModal.jsx';
import { fileMenu, folderMenu } from './FileContextMenu.jsx';
import UploadZone from '../upload/UploadZone.jsx';
import ConfirmDialog from '../common/ConfirmDialog.jsx';
import EmptyState from '../common/EmptyState.jsx';
import Skeleton from '../common/Skeleton.jsx';
import { useLibrary } from '../../app/providers/LibraryProvider.jsx';
import { useSettings } from '../../app/providers/ThemeProvider.jsx';
import { useToast } from '../common/Toast.jsx';
import { useFolders } from '../../hooks/useFolders.js';
import { useFiles } from '../../hooks/useFiles.js';
import { descendantIds, depthOf } from '../../utils/folderTree.js';
import { MAX_FOLDER_DEPTH } from '../../utils/constants.js';
import { friendlyError } from '../../utils/errors.js';

const PAGE = 60;

// One browser for both a subject root and any nested folder.
export default function Browser({ subjectId, folderId = null }) {
  const lib = useLibrary();
  const { subjects, folders, files: allFiles, status, uploadApi } = lib;
  const { settings } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const subject = subjects.find((s) => s.id === subjectId);
  const folder = folderId ? folders.find((f) => f.id === folderId) : null;
  const subFolders = useFolders(subjectId, folderId);
  const files = useFiles(subjectId, folderId, settings.sort);

  const [limit, setLimit] = useState(PAGE);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [modal, setModal] = useState(null); // {type, target}
  const lastModal = useRef(null);
  if (modal) lastModal.current = modal;
  const m = modal || lastModal.current; // keeps text stable while a dialog animates out
  const run = useCallback((fn, ok) => fn().then(() => ok && toast.push(ok)).catch((e) => toast.error(friendlyError(e))), [toast]);

  const countFor = useCallback((f) => folders.filter((x) => x.parent_folder_id === f.id).length + allFiles.filter((x) => x.folder_id === f.id).length, [folders, allFiles]);
  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const exit = () => { setSelecting(false); setSelected(new Set()); };

  const selFolders = useMemo(() => subFolders.filter((f) => selected.has(f.id)), [subFolders, selected]);
  const selFiles = useMemo(() => files.filter((f) => selected.has(f.id)), [files, selected]);

  if (status === 'loading') return <Skeleton style={{ height: 240 }} />;
  if (!subject || (folderId && !folder)) {
    return <EmptyState icon={FolderOpen} title="This location no longer exists" text="It may have been deleted or moved on another device."><button className="btn" onClick={() => navigate('/')}>Back to library</button></EmptyState>;
  }

  const atMaxDepth = depthOf(folders, folderId) >= MAX_FOLDER_DEPTH;
  const fav = (kind) => (item) => run(() => lib.toggleFavourite(kind, item.id));
  const fMenu = (f) => folderMenu({ folder: f, isFav: lib.isFav('folder', f.id), onRename: (t) => setModal({ type: 'renameFolder', target: t }), onMove: (t) => setModal({ type: 'move', folderIds: [t.id], fileIds: [] }), onFavourite: fav('folder'), onDelete: (t) => setModal({ type: 'deleteFolder', target: t }) });
  const flMenu = (f) => fileMenu({ file: f, isFav: lib.isFav('file', f.id), navigate, onRename: (t) => setModal({ type: 'renameFile', target: t }), onMove: (t) => setModal({ type: 'move', folderIds: [], fileIds: [t.id] }), onFavourite: fav('file'), onDelete: (t) => setModal({ type: 'deleteFiles', files: [t] }) });

  const doMove = async ({ subjectId: sid, folderId: fid, parentId }) => {
    const { folderIds, fileIds } = modal;
    for (const id of folderIds) await lib.moveFolder(id, { subjectId: sid, parentId });
    if (fileIds.length) await lib.moveFiles(fileIds, { subjectId: sid, folderId: fid });
    toast.push('Moved'); exit();
  };
  const empty = !subFolders.length && !files.length;
  const title = folder ? folder.name : subject.name;

  return (
    <UploadZone onFiles={(fs) => uploadApi.addFiles(fs, { subjectId, folderId })}>
      {(openPicker) => (
        <>
          <div className="browser-head" style={{ '--c': subject.color }}>
            <div>
              <h1 className="page-title">{title}</h1>
              <p className="page-sub num">{subFolders.length} folders, {files.length} files{subject.description && !folder ? ` / ${subject.description}` : ''}</p>
            </div>
            <div className="head-actions">
              <button className="btn" onClick={() => setModal({ type: 'newFolder' })} disabled={atMaxDepth}><FolderPlus size={16} strokeWidth={1.6} />New folder</button>
              <button className="btn primary" onClick={openPicker}><Upload size={16} strokeWidth={1.6} />Upload files</button>
              {!empty && <button className="btn" aria-pressed={selecting} onClick={() => (selecting ? exit() : setSelecting(true))}><CheckSquare size={16} strokeWidth={1.6} />{selecting ? 'Done' : 'Select'}</button>}
            </div>
          </div>

          {selecting && (
            <div className="selection-bar" role="toolbar" aria-label="Bulk actions">
              <span className="num">{selected.size} selected</span>
              <button className="btn" disabled={!selected.size} onClick={() => setModal({ type: 'move', folderIds: selFolders.map((f) => f.id), fileIds: selFiles.map((f) => f.id) })}><FolderInput size={16} strokeWidth={1.6} />Move</button>
              <button className="btn danger" disabled={!selected.size} onClick={() => setModal({ type: 'bulkDelete' })}><Trash2 size={16} strokeWidth={1.6} />Delete</button>
              <button className="btn" onClick={exit}><X size={16} strokeWidth={1.6} />Cancel</button>
            </div>
          )}

          {empty ? (
            <EmptyState icon={FileUp} title="Nothing here yet" text="Drop PDFs or images anywhere on this page, or create a folder to organise this subject.">
              <div className="head-actions" style={{ justifyContent: 'center' }}>
                <button className="btn primary" onClick={openPicker}><Upload size={16} strokeWidth={1.6} />Upload files</button>
                <button className="btn" onClick={() => setModal({ type: 'newFolder' })}><FolderPlus size={16} strokeWidth={1.6} />New folder</button>
              </div>
            </EmptyState>
          ) : (
            <>
              {subFolders.length > 0 && <><div className="section-label">Folders</div>
                <FolderGrid folders={subFolders} view={settings.view} color={subject.color} menuFor={fMenu} countFor={countFor} selecting={selecting} selected={selected} onSelect={toggle} isFav={lib.isFav} /></>}
              {files.length > 0 && <><div className="section-label">Files</div>
                <FileList files={files.slice(0, limit)} view={settings.view} menuFor={flMenu} selecting={selecting} selected={selected} onSelect={toggle} isFav={lib.isFav} />
                {files.length > limit && <div className="more"><button className="btn" onClick={() => setLimit((l) => l + PAGE)}>Show more ({files.length - limit} remaining)</button></div>}</>}
            </>
          )}

          <CreateFolderModal open={modal?.type === 'newFolder'} title="New folder" submitLabel="Create folder" onClose={() => setModal(null)}
            onSubmit={(name) => lib.createFolder({ subjectId, parentId: folderId, name })} />
          <CreateFolderModal open={modal?.type === 'renameFolder'} title="Rename folder" initial={m?.target?.name} onClose={() => setModal(null)}
            onSubmit={(name) => lib.renameFolder(m.target.id, name)} />
          <CreateFolderModal open={modal?.type === 'renameFile'} title="Rename file" initial={m?.target?.name} onClose={() => setModal(null)}
            onSubmit={(name) => lib.renameFile(m.target.id, name)} />
          <MoveModal open={modal?.type === 'move'} folderIds={m?.folderIds} onClose={() => setModal(null)} onMove={doMove} />
          <ConfirmDialog open={modal?.type === 'deleteFolder'} title={`Delete "${m?.target?.name}"?`} onClose={() => setModal(null)}
            message={m?.type === 'deleteFolder' ? `This deletes the folder, ${descendantIds(folders, m.target.id).size} nested folders and ${allFiles.filter((f) => f.folder_id === m.target.id || descendantIds(folders, m.target.id).has(f.folder_id)).length} files, including the stored documents. It cannot be undone.` : ''}
            onConfirm={() => run(() => lib.deleteFolder(m.target.id), 'Folder deleted')} />
          <ConfirmDialog open={modal?.type === 'deleteFiles'} title="Delete file?" onClose={() => setModal(null)}
            message={`"${m?.files?.[0]?.name}" will be permanently deleted from storage.`}
            onConfirm={() => run(() => lib.deleteFiles(m.files), 'File deleted')} />
          <ConfirmDialog open={modal?.type === 'bulkDelete'} title={`Delete ${selected.size} items?`} onClose={() => setModal(null)}
            message={`This permanently deletes ${selFolders.length} folders (with everything inside) and ${selFiles.length} files, including the stored documents.`}
            onConfirm={() => run(async () => { for (const f of selFolders) await lib.deleteFolder(f.id); if (selFiles.length) await lib.deleteFiles(selFiles); exit(); }, 'Deleted')} />
        </>
      )}
    </UploadZone>
  );
}
