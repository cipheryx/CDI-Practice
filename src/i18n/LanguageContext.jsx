import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGES, fillNodes, fillText, findText } from './translate'

const STORAGE_KEY = 'cdi-language'
const LOADERS = {
  en: async () => (await import('./en')).default,
  uz: async () => (await import('./uz')).default,
  ru: async () => (await import('./ru')).default,
}

const LanguageContext = createContext(null)
const isKnown = code => LANGUAGES.some(l => l.code === code)

function savedLanguage() {
  try { return localStorage.getItem(STORAGE_KEY) } catch { return null }
}

/** The saved choice, else the browser's language when we have it, else English. */
export function preferredLanguage() {
  const saved = savedLanguage()
  if (isKnown(saved)) return saved
  const fromBrowser = (navigator.languages ?? [navigator.language]).map(l => l.slice(0, 2)).find(isKnown)
  return fromBrowser ?? 'en'
}

/** Loads a language, falling back to English if its file can't be fetched. */
export async function loadLanguage(code) {
  try {
    return { language: code, dictionary: await LOADERS[code]() }
  } catch (err) {
    console.warn(`[i18n] could not load "${code}":`, err)
    return { language: 'en', dictionary: {} }
  }
}

/** `initial` comes from loadLanguage, so the first paint is already in the right language. */
export function LanguageProvider({ initial, children }) {
  const [{ language, dictionary }, setLoaded] = useState(initial)

  useEffect(() => { document.documentElement.lang = language }, [language])

  const setLanguage = useCallback(async (code) => {
    const loaded = await loadLanguage(code)
    setLoaded(loaded)
    try { localStorage.setItem(STORAGE_KEY, loaded.language) } catch { /* private mode: lasts until reload */ }
  }, [])

  const value = useMemo(() => {
    const { locale } = LANGUAGES.find(l => l.code === language)
    return {
      language,
      setLanguage,
      t: (key, vars) => fillText(findText(dictionary, language, key, vars), vars),
      tNodes: (key, vars) => fillNodes(findText(dictionary, language, key, vars), vars),
      // Chrome has no short Uzbek month names ("M12"), so Uzbek dates are written in numbers
      formatDate: (iso, options) => new Date(iso).toLocaleDateString(locale, language === 'uz' && options?.month ? { ...options, month: 'numeric' } : options),
    }
  }, [language, dictionary, setLanguage])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}
