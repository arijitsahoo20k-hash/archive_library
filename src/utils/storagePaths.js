export function extOf(name) {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
}
// {user_id}/{subject_id}/{folder_id|root}/{unique_id}.{ext}
export function buildPath(userId, subjectId, folderId, name) {
  return `${userId}/${subjectId}/${folderId || 'root'}/${crypto.randomUUID()}.${extOf(name)}`;
}
