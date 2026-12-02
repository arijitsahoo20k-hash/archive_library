import { supabase } from './supabase.js';
import { removeObjects } from './fileService.js';

const unwrap = ({ data, error }) => { if (error) throw error; return data; };
const chunk = (arr, n = 100) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

export async function ensureDefaults() {
  const { error } = await supabase.rpc('ensure_default_subjects');
  if (error) console.warn('ensure_default_subjects failed', error);
}

// Every table is paged: the API silently caps a single response at 1000 rows.
async function fetchAll(table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = unwrap(await supabase.from(table).select('*').order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
export async function fetchLibrary() {
  const [subjects, folders, favourites, progress, files] = await Promise.all(
    ['subjects', 'folders', 'favourites', 'reading_progress', 'files'].map(fetchAll));
  return { subjects, folders, favourites, progress, files };
}

// Storage objects of every deleted file row (also cascades) are queued by a database trigger.
// Draining the queue removes the objects, then the queue rows. Safe to repeat.
export async function drainStorageGc() {
  for (let i = 0; i < 50; i++) {
    const rows = unwrap(await supabase.from('storage_gc').select('storage_path').limit(100));
    if (!rows.length) return;
    const paths = rows.map((r) => r.storage_path);
    await removeObjects(paths);
    const { error } = await supabase.from('storage_gc').delete().in('storage_path', paths);
    if (error) throw error;
  }
}

export const insertRow = async (table, values) => unwrap(await supabase.from(table).insert(values).select().single());
export const updateRow = async (table, id, patch) => unwrap(await supabase.from(table).update(patch).eq('id', id).select().single());
export async function updateMany(table, ids, patch) {
  const out = [];
  for (const c of chunk(ids)) out.push(...unwrap(await supabase.from(table).update(patch).in('id', c).select()));
  return out;
}
export async function deleteRows(table, ids) {
  for (const c of chunk(ids)) {
    const { error } = await supabase.from(table).delete().in('id', c);
    if (error) throw error;
  }
}
export async function moveFolderRpc(folder, subject, parent) {
  const { error } = await supabase.rpc('move_folder', { p_folder: folder, p_subject: subject, p_parent: parent });
  if (error) throw error;
}
export const upsertProgress = async (row) =>
  unwrap(await supabase.from('reading_progress').upsert(row, { onConflict: 'user_id,file_id' }).select().single());
export const deleteFavourite = (id) => deleteRows('favourites', [id]);
