export function friendlyError(e) {
  if (!e) return 'Something went wrong.';
  if (e.name === 'AbortError') return 'Cancelled.';
  const msg = e.message || String(e);
  if (e.code === '23505' || /duplicate key/i.test(msg)) return 'An item with that name already exists.';
  if (e.code === '42501' || /row-level security|not authorized|permission/i.test(msg)) return 'You do not have permission to do that.';
  if (/JWT|expired|not authenticated/i.test(msg)) return 'Your session has expired. Please sign in again.';
  if (/Failed to fetch|NetworkError|network/i.test(msg) || (typeof navigator !== 'undefined' && !navigator.onLine)) return 'Network problem. Check your connection and try again.';
  if (/cycle|inside one of its own/i.test(msg)) return 'A folder cannot be moved inside itself.';
  if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password.';
  if (/already registered/i.test(msg)) return 'An account with this email already exists.';
  return msg;
}
