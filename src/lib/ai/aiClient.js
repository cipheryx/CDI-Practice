// Browser-side helpers that call our own /api endpoints. The Gemini key stays
// on the server; the browser only ever talks to these same-origin routes, and
// only ever with the signed-in user's access token attached.
import { postJsonAuthed } from '../apiFetch'

/**
 * Ask the AI examiner to assess a Writing submission.
 * @returns structured feedback object (see api/_lib/prompts.js).
 */
export function getWritingFeedback({ task, promptText, essay, minWords, language }) {
  return postJsonAuthed('/api/writing-feedback', { task, promptText, essay, minWords, language }).then(d => d.feedback)
}

/**
 * Send the conversation to the tutor and get the next reply.
 * @param messages [{ role: 'user'|'assistant', content, seal?, photos?, hasOlderPhotos? }], see withPhotoData
 * @param context  short human-readable string about where the learner is
 * @param language the page language, for when the message itself could be in any
 * @returns the reply as a message. Keep its `seal`: the server ignores coach messages without one.
 */
export function askTutor({ messages, context, language }) {
  return postJsonAuthed('/api/tutor', { messages, context, language })
    .then(({ reply, seal }) => ({ role: 'assistant', content: reply, seal }))
}
