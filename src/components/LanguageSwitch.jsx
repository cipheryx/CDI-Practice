import { LANGUAGES } from '../i18n/translate'
import { useLanguage } from '../i18n/LanguageContext'
import './LanguageSwitch.css'

export function LanguageSwitch({ className = '' }) {
  const { language, setLanguage } = useLanguage()
  return (
    <div className={`lang-switch${className ? ` ${className}` : ''}`} role="group" aria-label="Language · Til · Язык">
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={label}
          aria-label={label}
          aria-pressed={language === code}
          onClick={() => setLanguage(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
