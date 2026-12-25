import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useTestHistory } from '../../lib/useTestHistory'
import { TestCard } from '../../components/TestCard'
import { Skeleton } from '../../components/Skeleton'
import { useLanguage } from '../../i18n/LanguageContext'
import '../reading/ReadingHome.css'
import { LeaningPanel } from '../../components/panels/Panels'
import './ListeningHome.css'

function countQuestions(content) {
  return (content?.sections ?? [])
    .flatMap(s => s.groups ?? [])
    .flatMap(g => g.questions ?? [])
    .length
}

// Generic section labels — never the real recording topics.
function partLabels(content, t) {
  const n = (content?.sections ?? []).length || 4
  return Array.from({ length: n }, (_, i) => t('Part {n}', { n: i + 1 }))
}

export default function ListeningHome() {
  const { t, tNodes } = useLanguage()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedBook, setSelectedBook] = useState(null)
  const [starting, setStarting] = useState(false)
  const { history } = useTestHistory(user, 'listening')

  useEffect(() => {
    let query = supabase
      .from('tests_public')
      .select('id, skill, book, test_label, variant, duration_seconds, content, published')
      .eq('skill', 'listening')
      .order('book')
      .order('test_label')

    if (!import.meta.env.DEV) {
      query = query.eq('published', true)
    }

    query.then(({ data, error: err }) => {
      if (err) setError(t('Could not load tests. Please try again.'))
      else setTests(data ?? [])
      setLoading(false)
    })
  }, [])

  const books = tests.reduce((acc, t) => {
    if (!acc[t.book]) acc[t.book] = []
    acc[t.book].push(t)
    return acc
  }, {})
  const bookNames = Object.keys(books).sort()

  async function startTest(test) {
    if (starting) return
    setStarting(true)
    setError('')

    const { data: attempt, error: err } = await supabase
      .from('attempts')
      .insert({
        user_id: user.id,
        test_id: test.id,
        skill: 'listening',
        started_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (err || !attempt) {
      setError(t('Could not start the test. Please try again.'))
      setStarting(false)
      return
    }

    navigate(`/listening/exam/${test.id}?attempt=${attempt.id}`)
  }

  if (loading) {
    return (
      <div className="rh-page rh-page--wide" role="status" aria-label={t('Loading Listening tests')}>
        <Skeleton w="260px" h="2.5rem" />
        <div className="rh-book-grid rh-book-grid--loading">
          {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <Skeleton key={i} h="190px" radius="22px" />)}
        </div>
      </div>
    )
  }

  // ── Book landing ──────────────────────────────────────────────────────────
  if (selectedBook === null) {
    return (
      <div className="rh-page rh-page--wide" data-skill="listening">
        <header className="rh-header rh-header--object skill-block--listening">
          <h1 className="rh-title">{t('Listening')}</h1>
          <p className="rh-subtitle">
            {t('Choose a test collection to begin. Audio plays once through all four parts — you have 30 minutes to complete your answers.')}
          </p>
          <LeaningPanel skill="listening" />
        </header>

        {error && <p className="rh-error" role="alert">{t(error)}</p>}

        {bookNames.length === 0 ? (
          <div className="rh-empty">
            <p className="rh-empty-title">{t('No tests available yet')}</p>
            <p className="rh-empty-body">{t('New papers are on the way. Check back soon.')}</p>
          </div>
        ) : (
          <div className="rh-book-grid">
            {bookNames.map(book => (
              <button key={book} className="rh-book-card" onClick={() => setSelectedBook(book)}>
                <span className="rh-bc-ghost" aria-hidden="true">{book.match(/\d+/)?.[0]}</span>
                <div className="rh-bc-body">
                  <div className="rh-bc-name">{book}</div>
                  <div className="rh-bc-count">
                    {t('{n} tests', { n: books[book].length })}
                  </div>
                </div>
                <span className="rh-bc-arrow">→</span>
              </button>
            ))}
          </div>
        )}

        <div className="rh-tips">
          <h2 className="rh-tips-title">{t('Before you begin')}</h2>
          <ul className="rh-tips-list">
            <li>{t('Make sure your speakers or headphones are working before you start.')}</li>
            <li>{t('Audio plays once only — you cannot pause, rewind, or replay during the test.')}</li>
            <li>{t('You can switch between Part tabs at any time while the audio plays.')}</li>
            <li>{t('The test auto-submits when the 30-minute timer reaches zero.')}</li>
          </ul>
        </div>
      </div>
    )
  }

  // ── Test list view ────────────────────────────────────────────────────────
  return (
    <div className="rh-page rh-page--wide" data-skill="listening">
      <button className="rh-back-btn" onClick={() => setSelectedBook(null)}>
        {t('← All collections')}
      </button>

      <header className="rh-header">
        <h1 className="rh-title">{selectedBook}</h1>
        <p className="rh-subtitle">
          {tNodes('Select a test to begin. Audio plays once, and the timer starts immediately after you click {start}.', { start: <strong key="start">{t('Start')}</strong> })}
        </p>
      </header>

      {error && <p className="rh-error" role="alert">{t(error)}</p>}

      <div className="test-grid">
        {books[selectedBook].map(test => {
          const h = history[test.id]
          const done = h?.count > 0
          const isDraft = import.meta.env.DEV && !test.published
          const status = done ? 'done' : h?.inProgress ? 'inprogress' : 'notdone'
          return (
            <TestCard
              key={test.id}
              title={test.test_label + (isDraft ? '  ·  DRAFT' : '')}
              status={status}
              items={partLabels(test.content, t)}
              meta={t('Academic Listening · {n} questions · 30 min', { n: countQuestions(test.content) })}
              ctaLabel={starting ? '…' : done ? 'Retake' : 'Start'}
              disabled={starting}
              onStart={() => startTest(test)}
              footer={h && (h.best != null || done) ? (
                <>
                  {h.best != null && <span>{t('Best')} <span className="num">{h.best}</span></span>}
                  {done && <span className="num">{t('{n} attempts', { n: h.count })}</span>}
                </>
              ) : null}
            />
          )
        })}
      </div>

      <div className="rh-tips">
        <h2 className="rh-tips-title">{t('Before you begin')}</h2>
        <ul className="rh-tips-list">
          <li>{t('Make sure your speakers or headphones are working before you start.')}</li>
          <li>{t('Audio plays once only — you cannot pause, rewind, or replay during the test.')}</li>
          <li>{t('You can switch between Part tabs at any time while the audio plays.')}</li>
          <li>{t('The test auto-submits when the 30-minute timer reaches zero.')}</li>
        </ul>
      </div>
    </div>
  )
}
