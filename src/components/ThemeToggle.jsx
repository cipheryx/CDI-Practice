import { useTheme } from '../context/ThemeContext'
import { NavIcon } from './NavIcon'
import { useLanguage } from '../i18n/LanguageContext'

/**
 * Sun/moon toggle button.
 * Use className="theme-toggle--page" for floating placement on light/dark page bg.
 * Default styling inherits colour from parent (works on primary-coloured headers).
 */
export function ThemeToggle({ className = '' }) {
  const { t } = useLanguage()
  const { theme, toggle } = useTheme()
  const isDark = theme === 'dark'
  return (
    <button
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      onClick={toggle}
      aria-label={isDark ? t('Switch to light mode') : t('Switch to dark mode')}
      title={isDark ? t('Light mode') : t('Dark mode')}
    >
      <NavIcon name={isDark ? 'sun' : 'moon'} />
    </button>
  )
}
