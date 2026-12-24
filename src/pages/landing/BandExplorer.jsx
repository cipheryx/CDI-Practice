import { useState } from 'react'
import { BandDial } from '../../components/BandDial'
import { useInView } from '../../lib/useInView'
import { rawNeededFor } from '../../lib/marking/bandScore'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import './BandExplorer.css'

const MIN_BAND = 4
const MAX_BAND = 9
const QUESTION_COUNT = 40

function opens(band) {
  if (band >= 8) return msg('Professional registration and the highest visa streams')
  if (band >= 7) return msg('Most postgraduate offers')
  if (band >= 6) return msg('Most undergraduate offers')
  return msg('Foundation and pathway courses')
}

export function BandExplorer() {
  const { t, tNodes } = useLanguage()
  const [band, setBand] = useState(7)
  const [ref, inView] = useInView()

  const correctOf = raw =>
    tNodes('{raw} of {total} correct', { raw: <span key="raw" className="num">{raw}</span>, total: QUESTION_COUNT })

  return (
    <section className="bx" aria-labelledby="bx-h" ref={ref}>
      <div className="bx-dial">
        <BandDial value={inView ? band : 0}>
          <span className="bx-band">{band.toFixed(1)}</span>
        </BandDial>
      </div>

      <div className="bx-copy">
        <h2 id="bx-h">{t('What does your band ask of you?')}</h2>
        <p className="bx-lead">
          {t('IELTS reports every paper from 0 to 9. Drag to the band you need and see how many answers that means.')}
        </p>

        <label className="bx-slider">
          <span>{t('Band I need')}</span>
          <input
            type="range"
            min={MIN_BAND}
            max={MAX_BAND}
            step="0.5"
            value={band}
            onChange={e => setBand(Number(e.target.value))}
            aria-valuetext={`${t('Band')} ${band}`}
            style={{ '--pos': `${((band - MIN_BAND) / (MAX_BAND - MIN_BAND)) * 100}%` }}
          />
          <span className="bx-ends num" aria-hidden="true"><span>4</span><span>9</span></span>
        </label>

        <dl className="bx-facts" aria-live="polite">
          <div>
            <dt>{t('Reading')}</dt>
            <dd>{correctOf(rawNeededFor(band, 'academic'))}</dd>
          </div>
          <div>
            <dt>{t('Listening')}</dt>
            <dd>{correctOf(rawNeededFor(band, 'listening'))}</dd>
          </div>
          <div>
            <dt>{t('What it opens')}</dt>
            <dd>{t(opens(band))}</dd>
          </div>
        </dl>
        <p className="bx-note">{t('Approximate. The exact conversion shifts a little from paper to paper.')}</p>
      </div>
    </section>
  )
}
