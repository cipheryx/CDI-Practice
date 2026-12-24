import { supabase } from '../supabase'
import { photoPaths } from './chatList'

// Tables and bucket: supabase/phase16-coach-chats.sql. RLS limits every query to
// the signed-in learner, so none of these filter by user.
const TABLE = 'coach_chats'
const BUCKET = 'coach-photos'
const MAX_LISTED = 200

function check({ data, error }) {
  if (error) throw error
  return data
}

export async function listChats() {
  const rows = check(await supabase
    .from(TABLE)
    .select('id, title, pinned, updated_at')
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(MAX_LISTED))
  return rows.map(({ updated_at: updatedAt, ...chat }) => ({ ...chat, updatedAt }))
}

export async function loadChat(id) {
  return check(await supabase.from(TABLE).select('messages, material').eq('id', id).single())
}

export async function insertChat({ updatedAt, ...chat }) {
  check(await supabase.from(TABLE).insert({ ...chat, updated_at: updatedAt }))
}

export async function updateChat(id, { updatedAt, ...changes }) {
  check(await supabase.from(TABLE).update(updatedAt ? { ...changes, updated_at: updatedAt } : changes).eq('id', id))
}

export async function deleteChat(id) {
  const { messages } = await loadChat(id)
  await deletePhotos(photoPaths(messages))
  check(await supabase.from(TABLE).delete().eq('id', id))
}

/** Photo files don't go with the account by themselves, so this runs before it is deleted. */
export async function deleteAllPhotos() {
  const rows = check(await supabase.from(TABLE).select('messages'))
  await deletePhotos(rows.flatMap(row => photoPaths(row.messages)))
}

async function deletePhotos(paths) {
  if (paths.length > 0) check(await supabase.storage.from(BUCKET).remove(paths))
}

export async function uploadPhoto(path, blob) {
  check(await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }))
}

export async function downloadPhoto(path) {
  return check(await supabase.storage.from(BUCKET).download(path))
}
