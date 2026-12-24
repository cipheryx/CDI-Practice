export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-GB' },
  { code: 'uz', label: 'O‘zbekcha', locale: 'uz-Latn-UZ' },
  { code: 'ru', label: 'Русский', locale: 'ru-RU' },
]

/** Marks text that is defined outside a component and translated where it is shown. */
export const msg = text => text

/**
 * English text is the key, so anything missing still reads as English.
 * An entry can be an object of plural forms ({ one, few, many, other }), picked by `vars.n`.
 */
export function findText(dictionary, language, key, vars) {
  const entry = dictionary[key] ?? key
  if (typeof entry === 'string') return entry
  return entry[new Intl.PluralRules(language).select(vars?.n ?? 0)] ?? entry.other
}

const PLACEHOLDER = /\{(\w+)\}/g

export function fillText(text, vars = {}) {
  return text.replace(PLACEHOLDER, (whole, name) => vars[name] ?? whole)
}

/** Like fillText, but the values can be elements. Returns an array of children. */
export function fillNodes(text, vars) {
  return text.split(PLACEHOLDER).map((part, i) => (i % 2 ? vars[part] : part))
}
