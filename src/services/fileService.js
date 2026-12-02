import { supabase } from './supabase.js';
import { BUCKET } from '../utils/constants.js';

const cache = new Map();

// Private files are only ever reached through short-lived signed URLs.
export async function signedUrl(path, ttl = 6 * 3600) {
  const hit = cache.get(path);
  if (hit && hit.exp > Date.now() + 60_000) return hit.url;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, ttl);
  if (error) throw error;
  cache.set(path, { url: data.signedUrl, exp: Date.now() + ttl * 1000 });
  return data.signedUrl;
}

export async function removeObjects(paths) {
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET).remove(paths.slice(i, i + 100));
    if (error) throw error;
  }
}
