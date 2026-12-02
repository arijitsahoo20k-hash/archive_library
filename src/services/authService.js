import { supabase } from './supabase.js';

const check = ({ data, error }) => { if (error) throw error; return data; };

export const signUp = async (email, password, displayName) =>
  check(await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } }));
export const signIn = async (email, password) => check(await supabase.auth.signInWithPassword({ email, password }));
export const signOut = async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; };
export const requestPasswordReset = async (email) =>
  check(await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` }));
export const updatePassword = async (password) => check(await supabase.auth.updateUser({ password }));
export const getProfile = async (id) => check(await supabase.from('profiles').select('*').eq('id', id).maybeSingle());
export async function updateDisplayName(id, display_name) {
  const row = check(await supabase.from('profiles').update({ display_name }).eq('id', id).select().single());
  await supabase.auth.updateUser({ data: { display_name } }); // keeps the avatar initial in sync
  return row;
}
