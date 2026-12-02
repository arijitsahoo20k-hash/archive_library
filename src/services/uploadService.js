import { supabase, SUPABASE_URL, SUPABASE_KEY } from './supabase.js';
import { BUCKET } from '../utils/constants.js';
import { buildPath } from '../utils/storagePaths.js';
import { fileKind } from '../utils/fileValidation.js';
import { insertRow } from './libraryService.js';
import { removeObjects } from './fileService.js';

// XHR gives real upload progress and cancellation, which fetch() cannot.
async function putObject({ file, path, mime, signal, onProgress }) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your session has expired. Please sign in again.');
  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', 'max-age=3600');
    xhr.setRequestHeader('Content-Type', mime);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let msg = `Upload failed (${xhr.status}).`;
      try { msg = JSON.parse(xhr.responseText).message || msg; } catch { /* ignore */ }
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    if (signal) {
      if (signal.aborted) return reject(new DOMException('Upload cancelled', 'AbortError'));
      signal.addEventListener('abort', () => xhr.abort(), { once: true });
    }
    xhr.send(file);
  });
}

// Upload the object, then insert metadata. If the insert fails the object is removed again,
// so storage and database never drift apart.
export async function uploadFile({ file, name, mime, userId, subjectId, folderId, signal, onProgress }) {
  const path = buildPath(userId, subjectId, folderId, file.name);
  await putObject({ file, path, mime, signal, onProgress });
  try {
    return await insertRow('files', {
      subject_id: subjectId, folder_id: folderId || null, name, original_name: file.name,
      storage_path: path, mime_type: mime, file_size: file.size, file_type: fileKind(mime)
    });
  } catch (e) {
    await removeObjects([path]).catch(() => {});
    throw e;
  }
}
