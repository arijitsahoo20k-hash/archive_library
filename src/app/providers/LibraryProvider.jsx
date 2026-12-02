import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { useAuth } from './AuthProvider.jsx';
import * as api from '../../services/libraryService.js';
import { useRealtimeSync } from '../../hooks/useRealtimeSync.js';
import { useUpload } from '../../hooks/useUpload.js';
import { descendantIds } from '../../utils/folderTree.js';

const Ctx = createContext(null);
const UploadsCtx = createContext({ items: [], active: false });
export const useLibrary = () => useContext(Ctx);
export const useUploadItems = () => useContext(UploadsCtx);

const KEYS = ['subjects', 'folders', 'files', 'favourites', 'progress'];
const initial = { status: 'loading', error: null, subjects: [], folders: [], files: [], favourites: [], progress: [], lastSynced: null, sync: 'connecting' };
const ts = (r) => Date.parse(r.updated_at || r.created_at || 0) || 0;

function reducer(s, a) {
  switch (a.type) {
    case 'loading': return { ...s, status: 'loading', error: null };
    case 'loaded': {
      // Merge instead of replace: keep rows that are newer locally, and rows created after the snapshot began.
      const merged = {};
      for (const k of KEYS) {
        const local = new Map(s[k].map((r) => [r.id, r]));
        const server = new Set(a.data[k].map((r) => r.id));
        const out = a.data[k].map((r) => { const l = local.get(r.id); return l && ts(l) > ts(r) ? l : r; });
        s[k].forEach((l) => { if (!server.has(l.id) && ts(l) > a.startedAt - 30000) out.push(l); });
        merged[k] = out;
      }
      return { ...s, ...merged, status: 'ready', error: null, lastSynced: Date.now() };
    }
    case 'error': return { ...s, status: s.status === 'ready' ? 'ready' : 'error', error: a.error };
    case 'sync': return { ...s, sync: a.value, ...(a.value === 'live' ? { lastSynced: Date.now() } : {}) };
    case 'upsert': {
      const list = s[a.key];
      const i = list.findIndex((x) => x.id === a.row.id);
      if (i < 0) return { ...s, [a.key]: [...list, a.row], lastSynced: Date.now() };
      if (list[i].updated_at && a.row.updated_at && ts(list[i]) > ts(a.row)) return s; // never regress to an older version
      const next = list.slice(); next[i] = a.row;
      return { ...s, [a.key]: next, lastSynced: Date.now() };
    }
    case 'remove': {
      const ids = new Set(a.ids);
      if (!s[a.key].some((x) => ids.has(x.id))) return s;
      return { ...s, [a.key]: s[a.key].filter((x) => !ids.has(x.id)), lastSynced: Date.now() };
    }
    default: return s;
  }
}

export default function LibraryProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initial);
  const ref = useRef(state);
  ref.current = state;
  const inflight = useRef(null);

  const reload = useCallback(() => {
    if (inflight.current) return inflight.current;
    const startedAt = Date.now();
    inflight.current = api.fetchLibrary()
      .then((data) => dispatch({ type: 'loaded', data, startedAt }))
      .catch((e) => dispatch({ type: 'error', error: e }))
      .finally(() => { inflight.current = null; });
    return inflight.current;
  }, []);
  const retryLoad = useCallback(() => { dispatch({ type: 'loading' }); return reload(); }, [reload]);

  const drain = useCallback(() => api.drainStorageGc().catch((e) => console.warn('Storage clean-up deferred', e)), []);

  useEffect(() => { api.ensureDefaults().then(reload).then(drain); }, [reload, drain]);
  useRealtimeSync(user.id, dispatch, reload);

  // Realtime DELETE events are unreliable under RLS, so also resync when the tab returns or the network comes back.
  useEffect(() => {
    let last = Date.now();
    const sync = () => { if (Date.now() - last > 15000) { last = Date.now(); reload(); } };
    const vis = () => document.visibilityState === 'visible' && sync();
    document.addEventListener('visibilitychange', vis); window.addEventListener('online', sync);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', sync); };
  }, [reload]);

  const up = useCallback((key, row) => dispatch({ type: 'upsert', key, row }), []);
  const rm = useCallback((key, ids) => dispatch({ type: 'remove', key, ids }), []);
  const nextOrder = (list) => list.reduce((m, x) => Math.max(m, x.sort_order), -1) + 1;

  const actions = useMemo(() => {
    const A = {
      async createSubject({ name, color, description }) {
        const row = await api.insertRow('subjects', { name: name.trim(), color, description: description?.trim() || null, sort_order: nextOrder(ref.current.subjects) });
        up('subjects', row); return row;
      },
      async updateSubject(id, patch) { up('subjects', await api.updateRow('subjects', id, patch)); },
      async reorderSubject(id, dir) {
        const list = [...ref.current.subjects].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
        const i = list.findIndex((s) => s.id === id), j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return;
        const order = list.map((s) => s.id); [order[i], order[j]] = [order[j], order[i]];
        const changed = order.map((sid, idx) => [sid, idx]).filter(([sid, idx]) => list.find((s) => s.id === sid).sort_order !== idx);
        const rows = await Promise.all(changed.map(([sid, idx]) => api.updateRow('subjects', sid, { sort_order: idx })));
        rows.forEach((r) => up('subjects', r));
      },
      // Deletes go database-first. A trigger queues the storage objects of every removed file row
      // (including cascades and files added on other devices); drain() then removes them.
      async deleteSubject(id) {
        const { files, folders } = ref.current;
        await api.deleteRows('subjects', [id]);
        rm('files', files.filter((f) => f.subject_id === id).map((f) => f.id));
        rm('folders', folders.filter((f) => f.subject_id === id).map((f) => f.id));
        rm('subjects', [id]);
        drain();
      },
      async createFolder({ subjectId, parentId, name }) {
        const sibs = ref.current.folders.filter((f) => f.subject_id === subjectId && (f.parent_folder_id || null) === (parentId || null));
        const row = await api.insertRow('folders', { subject_id: subjectId, parent_folder_id: parentId || null, name: name.trim(), sort_order: nextOrder(sibs) });
        up('folders', row); return row;
      },
      async renameFolder(id, name) { up('folders', await api.updateRow('folders', id, { name: name.trim() })); },
      async moveFolder(id, { subjectId, parentId }) {
        const { folders, files } = ref.current;
        if (parentId === id || (parentId && descendantIds(folders, id).has(parentId))) throw new Error('A folder cannot be moved inside itself.');
        await api.moveFolderRpc(id, subjectId, parentId || null);
        const ids = new Set([id, ...descendantIds(folders, id)]);
        folders.filter((f) => ids.has(f.id)).forEach((f) => up('folders', { ...f, subject_id: subjectId, ...(f.id === id ? { parent_folder_id: parentId || null } : {}) }));
        files.filter((f) => ids.has(f.folder_id)).forEach((f) => up('files', { ...f, subject_id: subjectId }));
      },
      async deleteFolder(id) {
        const { folders, files } = ref.current;
        const ids = new Set([id, ...descendantIds(folders, id)]);
        await api.deleteRows('folders', [id]); // nested folders, files and favourites cascade in the database
        rm('files', files.filter((f) => ids.has(f.folder_id)).map((f) => f.id)); rm('folders', [...ids]);
        drain();
      },
      async renameFile(id, name) { up('files', await api.updateRow('files', id, { name: name.trim() })); },
      async moveFiles(ids, { subjectId, folderId }) {
        const rows = await api.updateMany('files', ids, { subject_id: subjectId, folder_id: folderId || null });
        rows.forEach((r) => up('files', r));
      },
      async deleteFiles(list) {
        await api.deleteRows('files', list.map((f) => f.id));
        rm('files', list.map((f) => f.id));
        drain();
      },
      async toggleFavourite(kind, id) {
        const col = `${kind}_id`;
        const existing = ref.current.favourites.find((f) => f[col] === id);
        if (existing) { await api.deleteFavourite(existing.id); rm('favourites', [existing.id]); }
        else up('favourites', await api.insertRow('favourites', { [col]: id }));
      },
      async saveProgress(fileId, { page, zoom }) {
        up('progress', await api.upsertProgress({ user_id: user.id, file_id: fileId, current_page: page, zoom_level: zoom ?? null }));
      },
      async markOpened(fileId) {
        const cur = ref.current.progress.find((p) => p.file_id === fileId);
        await A.saveProgress(fileId, { page: cur?.current_page || 1, zoom: cur?.zoom_level ?? null });
      },
      addFile: (row) => up('files', row)
    };
    return A;
  }, [up, rm, user.id, drain]);

  const getState = useCallback(() => ref.current, []);
  const upload = useUpload({ userId: user.id, getState, onUploaded: actions.addFile });

  const favSet = useMemo(() => new Set(state.favourites.map((f) => f.file_id ? `file:${f.file_id}` : f.folder_id ? `folder:${f.folder_id}` : `subject:${f.subject_id}`)), [state.favourites]);
  const isFav = useCallback((kind, id) => favSet.has(`${kind}:${id}`), [favSet]);

  // Upload progress lives in its own context so a progress tick never re-renders the library.
  const value = useMemo(() => ({ ...state, ...actions, isFav, uploadApi: upload.api, reload, retryLoad }), [state, actions, isFav, upload.api, reload, retryLoad]);
  const uploadsValue = useMemo(() => ({ items: upload.items, active: upload.active }), [upload.items, upload.active]);
  return <Ctx.Provider value={value}><UploadsCtx.Provider value={uploadsValue}>{children}</UploadsCtx.Provider></Ctx.Provider>;
}
