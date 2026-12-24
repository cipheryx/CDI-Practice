export const MAX_TITLE_CHARS = 80
const AUTO_TITLE_CHARS = 48

export const cleanTitle = text => text.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_CHARS)

/** A chat is named after its first message until the learner renames it. */
export function titleFrom(text, fallback) {
  const line = cleanTitle(text)
  if (!line) return fallback
  if (line.length <= AUTO_TITLE_CHARS) return line
  const cut = line.slice(0, AUTO_TITLE_CHARS)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 20 ? cut.lastIndexOf(' ') : AUTO_TITLE_CHARS)}…`
}

/** Splits the saved chats into pinned and the rest, newest first. */
export function groupChats(chats) {
  const newestFirst = [...chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return { pinned: newestFirst.filter(c => c.pinned), recent: newestFirst.filter(c => !c.pinned) }
}

export const photoPaths = messages => messages.flatMap(m => m.photos ?? [])
