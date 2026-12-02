import { useEffect, useRef } from 'react';
import { supabase } from '../services/supabase.js';

const TABLES = [['subjects', 'subjects'], ['folders', 'folders'], ['files', 'files'], ['favourites', 'favourites'], ['reading_progress', 'progress']];

// One channel for the whole library (not one per file). Realtime only carries metadata;
// documents are always fetched from Storage. Upserts are idempotent by id, which also
// protects against duplicate events and echoes of our own writes.
export function useRealtimeSync(userId, dispatch, reload) {
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (!userId) return;
    let subscribedBefore = false;
    const ch = supabase.channel(`library:${userId}`);
    TABLES.forEach(([table, key]) => {
      ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` }, (p) => {
        if (p.eventType === 'DELETE') dispatch({ type: 'remove', key, ids: [p.old.id] });
        else dispatch({ type: 'upsert', key, row: p.new });
      });
    });
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        dispatch({ type: 'sync', value: 'live' });
        // Events may have been missed while disconnected: resync once on reconnect.
        if (subscribedBefore) reloadRef.current();
        subscribedBefore = true;
      } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) {
        dispatch({ type: 'sync', value: 'reconnecting' });
      }
    });
    return () => { supabase.removeChannel(ch); };
  }, [userId, dispatch]);
}
