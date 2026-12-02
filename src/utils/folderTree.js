export const byOrder = (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, undefined, { numeric: true });

export function descendantIds(folders, id) {
  const out = new Set();
  const walk = (pid) => folders.forEach((f) => { if (f.parent_folder_id === pid && !out.has(f.id)) { out.add(f.id); walk(f.id); } });
  walk(id);
  return out;
}
// Root -> ... -> folder
export function folderPath(folders, id) {
  const map = new Map(folders.map((f) => [f.id, f]));
  const path = [];
  let cur = map.get(id);
  while (cur && path.length < 20) { path.unshift(cur); cur = cur.parent_folder_id ? map.get(cur.parent_folder_id) : null; }
  return path;
}
export function depthOf(folders, id) { return id ? folderPath(folders, id).length : 0; }
