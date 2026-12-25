import { useLanguage } from '../i18n/LanguageContext'
import './BandStairs.css'

const BANDS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const TOP_BAND = 9

/** The nine IELTS bands as stairs: lit up to where you are, with a flag on your target. */
export function BandStairs({ current, target }) {
  const { t } = useLanguage()
  const spoken = [current != null && `${t('Your band')}: ${current}`, target != null && `${t('Target')}: ${target}`].filter(Boolean).join(', ')
  // A whole band is the middle of its step, so a half band is the edge between two steps
  const flagPlace = { '--x': (target - 0.5) / TOP_BAND, '--h': target / TOP_BAND }
  return (
    <div className="stairs" role="img" aria-label={spoken || t('No band yet')}>
      {BANDS.map((band, i) => {
        const lit = Math.min(1, Math.max(0, (current ?? 0) - (band - 1)))
        return (
          <span key={band} className="stair" style={{ '--h': band / TOP_BAND, '--lit': lit, '--i': i }}>
            <b>{band}</b>
          </span>
        )
      })}
      {target != null && (
        <span className="stairs-flag" style={flagPlace}>{t('Target')} {target}</span>
      )}
    </div>
  )
}
