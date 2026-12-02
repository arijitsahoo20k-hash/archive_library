import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { uploadFile } from '../services/uploadService.js';
import { validateFile, sniffMime, uniqueName } from '../utils/fileValidation.js';
import { friendlyError } from '../utils/errors.js';

const ACTIVE = ['queued', 'uploading'];

// Uploads run one at a time. Every queue entry carries a token; retrying or cancelling invalidates
// older entries, so a file can never be uploaded twice.
export function useUpload({ userId, getState, onUploaded }) {
  const [items, setItems] = useState([]);
  const list = useRef([]);
  const ctrls = useRef(new Map());
  const chain = useRef(Promise.resolve());
  const refs = useRef({});
  refs.current = { userId, getState, onUploaded };

  const commit = useCallback((fn) => { list.current = fn(list.current); setItems(list.current); }, []);
  const patch = useCallback((id, p) => commit((l) => l.map((i) => (i.id === id ? { ...i, ...p } : i))), [commit]);
  const find = (id) => list.current.find((i) => i.id === id);

  const process = useCallback(async (item) => {
    const ac = new AbortController();
    ctrls.current.set(item.id, ac);
    patch(item.id, { status: 'uploading', progress: 0, error: null });
    try {
      const row = await uploadFile({
        file: item.file, name: item.name, mime: item.mime, userId: refs.current.userId,
        subjectId: item.subjectId, folderId: item.folderId, signal: ac.signal,
        onProgress: (p) => patch(item.id, { progress: p })
      });
      refs.current.onUploaded(row);
      patch(item.id, { status: 'done', progress: 1 });
    } catch (e) {
      patch(item.id, e.name === 'AbortError' ? { status: 'cancelled' } : { status: 'error', error: friendlyError(e) });
    } finally { ctrls.current.delete(item.id); }
  }, [patch]);

  const enqueue = useCallback((id) => {
    const token = (find(id).token || 0) + 1;
    commit((l) => l.map((i) => (i.id === id ? { ...i, token, status: 'queued' } : i)));
    chain.current = chain.current.then(() => {
      const cur = find(id);
      if (!cur || cur.token !== token || cur.status !== 'queued') return undefined; // cancelled, retried or cleared
      return process(cur);
    }).catch(() => {});
  }, [commit, process]);

  const addFiles = useCallback(async (files, { subjectId, folderId }) => {
    const { files: existing } = refs.current.getState();
    const taken = new Set(existing.filter((f) => f.subject_id === subjectId && (f.folder_id || null) === (folderId || null)).map((f) => f.name));
    list.current.filter((i) => ACTIVE.includes(i.status) && i.subjectId === subjectId && i.folderId === (folderId || null)).forEach((i) => taken.add(i.name));
    const fresh = [];
    for (const file of files) {
      const id = crypto.randomUUID();
      let err = validateFile(file), mime = '';
      if (!err) { mime = await sniffMime(file).catch(() => ''); if (!mime) err = `"${file.name}" does not look like a PDF or a supported image.`; }
      if (err) { fresh.push({ id, name: file.name, status: 'error', progress: 0, error: err, fatal: true }); continue; }
      const name = uniqueName(file.name, taken);
      taken.add(name);
      fresh.push({ id, file, name, mime, subjectId, folderId: folderId || null, status: 'pending', progress: 0, token: 0 });
    }
    commit((l) => [...l, ...fresh]);
    fresh.filter((i) => i.status === 'pending').forEach((i) => enqueue(i.id));
  }, [commit, enqueue]);

  const cancel = useCallback((id) => {
    const c = ctrls.current.get(id);
    if (c) c.abort(); else patch(id, { status: 'cancelled' });
  }, [patch]);
  const retry = useCallback((id) => { const it = find(id); if (it && !it.fatal) enqueue(id); }, [enqueue]);
  const clearFinished = useCallback(() => commit((l) => l.filter((i) => ACTIVE.includes(i.status))), [commit]);

  // Leaving with uploads in flight would orphan objects: warn, and abort cleanly on sign-out/unmount.
  const active = items.some((i) => ACTIVE.includes(i.status));
  useEffect(() => {
    if (!active) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [active]);
  useEffect(() => () => ctrls.current.forEach((c) => c.abort()), []);

  const api = useMemo(() => ({ addFiles, cancel, retry, clearFinished }), [addFiles, cancel, retry, clearFinished]);
  return { items, api, active };
}
