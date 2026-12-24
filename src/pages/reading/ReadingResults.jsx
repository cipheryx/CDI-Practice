import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useTargetBand } from '../../lib/useTargetBand'
import { useCoach } from '../../context/CoachContext'
import { mistakesMaterial, questionLookup, questionMaterial } from '../../lib/ai/coachContext'
import { useExamPrefs } from '../../lib/useExamPrefs'
import { mergeHighlightSpans } from '../../lib/highlighting/mergeHighlightSpans'
import BandRule from '../../components/BandRule'
import TypeAccuracyChart from '../../components/charts/TypeAccuracyChart'
import { durationText } from '../../i18n/duration'
import { useLanguage } from '../../i18n/LanguageContext'
import './ReadingResults.css'

// ── Helpers ───────────────────────────────────────────────────────────────────

const NO_ANSWER = '—'

function bandClass(band) {
  if (band >= 7) return 'band-high'
  if (band >= 5) return 'band-mid'
  return 'band-low'
}

function formatGiven(given) {
  if (Array.isArray(given)) return given.join(', ') || NO_ANSWER
  return given || NO_ANSWER
}

function formatAnswer(answer, groupType) {
  if (!Array.isArray(answer)) return answer ?? '—'
  return answer.join(groupType === 'choose_two' ? ' and ' : ' / ')
}

// ── Popover positioning ───────────────────────────────────────────────────────

const POP_W = 360
const POP_GAP = 8

function getPopoverStyle(anchorRect) {
  if (!anchorRect) return {}
  const W = window.innerWidth
  const H = window.innerHeight

  // Horizontal: left-align to trigger, shift left if near the right edge
  let left = anchorRect.left
  if (left + POP_W > W - POP_GAP) left = W - POP_W - POP_GAP
  if (left < POP_GAP) left = POP_GAP

  const spaceBelow = H - anchorRect.bottom - POP_GAP
  const spaceAbove = anchorRect.top - POP_GAP

  // Prefer downward; flip upward only when there is more room above.
  // Pass maxHeight so the popover is capped to the available space in whichever
  // direction we open — the CSS overflow-y:auto then handles internal scrolling.
  if (spaceBelow >= spaceAbove) {
    return { top: anchorRect.bottom + POP_GAP, left, width: POP_W, maxHeight: spaceBelow }
  }
  return { bottom: H - anchorRect.top + POP_GAP, left, width: POP_W, maxHeight: spaceAbove }
}

// ── Explanation Popover ───────────────────────────────────────────────────────

function ExplanationPopover({ item, anchorRect, onClose, onAskCoach }) {
  const { t } = useLanguage()
  const { pq, meta } = item

  useEffect(() => {
    function handleOutside(e) {
      if (e.target.closest('.review-popover')) return
      if (e.target.closest('.ev-qnum-box')) return
      if (e.target.closest('.rl-info-btn')) return
      onClose()
    }
    function handleKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  const answerDisplay = formatAnswer(pq.answer, meta?.group?.type)
  const givenDisplay  = formatGiven(pq.given)

  return createPortal(
    <div
      className="review-popover"
      style={getPopoverStyle(anchorRect)}
      role="dialog"
      aria-modal="false"
      aria-label={t('Explanation for question {n}', { n: pq.number })}
    >
      <div className="popover-header">
        <span className="popover-qnum">Q{pq.number}</span>
        {pq.correct
          ? <span className="badge-correct">{t('✓ Correct')}</span>
          : <span className="badge-wrong">{t('✗ Incorrect')}</span>}
        <button className="popover-close" onClick={onClose} aria-label={t('Close explanation')}>×</button>
      </div>

      {meta?.prompt && (
        <div className="popover-section">
          <span className="popover-label">{t('Question')}</span>
          <p className="popover-text">{meta.prompt}</p>
        </div>
      )}

      <div className="popover-section">
        <span className="popover-label">{t('Your answer')}</span>
        <span className={`popover-answer ${pq.correct ? 'answer-correct' : 'answer-wrong'}`}>
          {givenDisplay}
        </span>
      </div>

      {!pq.correct && (
        <div className="popover-section">
          <span className="popover-label">{t('Correct answer')}</span>
          <span className="popover-answer answer-correct">{answerDisplay}</span>
        </div>
      )}

      {meta?.explanation && (
        <div className="popover-section">
          <span className="popover-label">{t('Explanation')}</span>
          <p className="popover-text">{meta.explanation}</p>
        </div>
      )}

      {meta?.evidence?.quote && (
        <div className="popover-section">
          <span className="popover-label">{t('Evidence')}</span>
          <blockquote className="popover-quote">"{meta.evidence.quote}"</blockquote>
        </div>
      )}

      {meta?.paraphraseNote && (
        <div className="popover-section popover-paraphrase">
          <span className="popover-label">{t('Paraphrase / wording')}</span>
          <p className="popover-text">{meta.paraphraseNote}</p>
        </div>
      )}
      <button
        className="btn btn-primary btn-sm popover-coach"
        onClick={() => onAskCoach(pq, meta)}
      >
        {t('Ask the coach about this')}
      </button>
    </div>,
    document.body, // above the phone tab bar and the coach button
  )
}

// ── Multi-highlight renderer ──────────────────────────────────────────────────
// Merges overlapping/duplicate evidence spans into clusters so two questions
// that reference the same passage sentence both render their [N] boxes, e.g.
// a shared sentence shows [5][10] rather than dropping one of them.

function renderWithHighlights(text, items, openPopover, t) {
  const clusters = mergeHighlightSpans(text, items)
  if (clusters.length === 0) return [text]

  const parts = []
  let cursor = 0

  clusters.forEach((cluster, i) => {
    if (cluster.start > cursor) parts.push(text.slice(cursor, cluster.start))

    const allCorrect = cluster.items.every(it => it.pq.correct)
    const allWrong   = cluster.items.every(it => !it.pq.correct)
    const tintClass  = allCorrect ? 'ev-correct' : allWrong ? 'ev-wrong' : 'ev-mixed'

    parts.push(
      <mark key={i} className={`ev-highlight ${tintClass}`}>
        {text.slice(cluster.start, cluster.end)}
        {cluster.items.map(item => (
          <button
            key={item.pq.number}
            className={`ev-qnum-box ${item.pq.correct ? 'ev-qnum-correct' : 'ev-qnum-wrong'}`}
            onClick={e => { e.stopPropagation(); openPopover(item, e) }}
            onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); openPopover(item, e) } }}
            aria-label={`${t('Open explanation for question {n}', { n: item.pq.number })} (${item.pq.correct ? t('Correct') : t('Wrong')})`}
          >
            {item.pq.number}
          </button>
        ))}
      </mark>
    )
    cursor = cluster.end
  })

  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts
}

// ── Review: passage column ────────────────────────────────────────────────────

function PassagePanelReview({ sections, activeSection, onSectionChange, evidenceByPara, openPopover }) {
  const { t } = useLanguage()
  const sec = sections[activeSection]
  return (
    <div className="review-passage-col">
      <nav className="review-tabs" aria-label={t('Passages')}>
        {sections.map((s, i) => (
          <button
            key={s.id}
            className={`review-tab ${activeSection === i ? 'active' : ''}`}
            onClick={() => onSectionChange(i)}
            aria-current={activeSection === i ? 'page' : undefined}
          >
            {s.title}
          </button>
        ))}
      </nav>
      {sec && (
        <div className="review-passage-inner">
          <h2 className="review-passage-title">{sec.title}</h2>
          {sec.passage?.map(para => {
            const key = `${sec.id}:${para.ref}`
            const items = evidenceByPara[key] ?? []
            return (
              <div
                key={para.ref}
                className={`review-para ${items.length > 0 ? 'has-evidence' : ''}`}
              >
                <span className="para-ref" aria-label={t('Paragraph {ref}', { ref: para.ref })}>{para.ref}</span>
                <span className="para-text">
                  {items.length > 0
                    ? renderWithHighlights(para.text, items, openPopover, t)
                    : para.text}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Review: question list column ──────────────────────────────────────────────

function ReviewListPanel({ perQuestion, qMeta, sections, activePopoverNum, openPopover }) {
  const { t } = useLanguage()
  return (
    <div className="review-list-col">
      <div className="rl-header">{t('Questions')}</div>
      {sections.map(sec => {
        const secQs = perQuestion.filter(pq => qMeta[pq.number]?.sectionId === sec.id)
        if (secQs.length === 0) return null
        return (
          <div key={sec.id} className="rl-section-group">
            <div className="rl-section-title">{sec.title}</div>
            {secQs.map(pq => {
              const meta = qMeta[pq.number]
              const answerDisplay = formatAnswer(pq.answer, meta?.group?.type)
              const isActive = activePopoverNum === pq.number
              return (
                <div key={pq.number} className={`rl-row ${isActive ? 'rl-row-active' : ''}`}>
                  <span className="rl-qchip">Q{pq.number}</span>
                  <span className={`rl-mark ${pq.correct ? 'rl-correct' : 'rl-wrong'}`}>
                    {pq.correct ? '✓' : '✗'}
                  </span>
                  <span className="rl-answer">{t('Answer')}: {answerDisplay}</span>
                  <button
                    className="rl-info-btn"
                    onClick={e => openPopover({ pq, meta }, e)}
                    aria-label={t('Open explanation for question {n}', { n: pq.number })}
                  >ⓘ</button>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ReadingResults() {
  const { t, formatDate } = useLanguage()
  const { attemptId } = useParams()

  const { user } = useAuth()
  const [target] = useTargetBand(user)
  const prefs = useExamPrefs()

  const [attempt,        setAttempt]       = useState(null)
  const [test,           setTest]          = useState(null)
  const [testMeta,       setTestMeta]      = useState({})
  const [loading,        setLoading]       = useState(true)
  const [error,          setError]         = useState('')
  const [mode,           setMode]          = useState('results')  // 'results' | 'review'
  const [reviewSection,  setReviewSection] = useState(0)
  const [popover,        setPopover]       = useState(null)  // { item, anchorRect } | null

  const closePopover = useCallback(() => setPopover(null), [])
  const { askInPanel } = useCoach()

  function openPopover(item, e) {
    setPopover({ item, anchorRect: e.currentTarget.getBoundingClientRect() })
  }

  useEffect(() => {
    async function load() {
      const { data: att, error: e1 } = await supabase
        .from('attempts')
        .select('*')
        .eq('id', attemptId)
        .single()

      if (e1 || !att) { setError(t('Result not found.')); setLoading(false); return }
      setAttempt(att)

      // Full content (with answers/explanations) is released only for the
      // owner's own submitted attempt, via a SECURITY DEFINER RPC.
      const { data: review } = await supabase
        .rpc('get_review_content', { p_attempt_id: attemptId })
      if (review) {
        setTest(review.content)
        setTestMeta({ book: review.book, label: review.test_label })
      }

      setLoading(false)
    }
    load()
  }, [attemptId])

  if (loading) return <div className="results-loading" aria-live="polite">{t('Loading results…')}</div>
  if (error)   return <div className="results-error"><p>{t(error)}</p><Link to="/reading">{t('← Back to Reading')}</Link></div>

  const marked      = attempt.marked ?? {}
  const perQuestion = marked.perQuestion ?? []
  const sections    = test?.sections ?? []

  // Lookup: questionNumber → { question meta, group ref, sectionId }
  const qMeta = questionLookup(sections)

  function askAboutQuestion(pq, meta) {
    setPopover(null)
    askInPanel(pq.correct
      ? t('Explain question {n} to me. Why is my answer right?', { n: pq.number })
      : t('Explain question {n} to me. Why is my answer wrong, and how do I find the right one?', { n: pq.number }), {
      material: questionMaterial({ skill: 'reading', pq, meta, sections }),
    })
  }

  function askAboutMistakes() {
    askInPanel(t('Go through my mistakes in this test. What went wrong most, and how do I fix it?'), {
      material: mistakesMaterial({ skill: 'reading', title: [testMeta.book, testMeta.label].filter(Boolean).join(', '), band: attempt.band, perQuestion: perQuestion, qMeta }),
    })
  }

  const hasMistakes = perQuestion.some(q => !q.correct)

  // ── Results view ────────────────────────────────────────────────────────────

  if (mode === 'results') {
    // Computed at submit time; older attempts predate it and simply omit the panel.
    const byType = (marked.byType ?? [])
      .map(r => ({ ...r, accuracy: r.total ? r.correct / r.total : 0 }))
      .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total)

    return (
      <div className="results-page">
        <header className="results-head">
          <div>
            <p className="results-kicker num">{t('Reading · result')}</p>
            <h1 className="results-title">
              {testMeta.book ?? t('Academic Reading')}
              {testMeta.label ? <span className="results-title-sep"> · {testMeta.label}</span> : null}
            </h1>
            <p className="results-when">
              {attempt.submitted_at
                ? formatDate(attempt.submitted_at, { day: 'numeric', month: 'long', year: 'numeric' })
                : ''}
            </p>
          </div>
          <div className="results-head-actions">
            <Link to="/dashboard" className="btn btn-outline">{t('Dashboard')}</Link>
            {hasMistakes && (
              <button className="btn btn-outline" onClick={askAboutMistakes}>{t('Go through my mistakes')}</button>
            )}
            {sections.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={() => { setMode('review'); setPopover(null); setReviewSection(0) }}
              >
                {t('Review with feedback →')}
              </button>
            )}
          </div>
        </header>

        {sections.length === 0 && (
          <p className="results-review-note">
            {t('In-passage review isn’t available for this attempt — its test content has since been updated. Your score and the correct answers are shown below.')}
          </p>
        )}

        {/* ── The score, against the scale it is reported on ── */}
        <section className="results-band-card" aria-label={t('Your band')}>
          <div className="results-figures">
            <div className="rfig rfig--band">
              <span className="rfig-val num">{attempt.band ?? '—'}</span>
              <span className="rfig-lbl">{t('Band')}</span>
            </div>
            <div className="rfig">
              <span className="rfig-val num">
                {marked.raw ?? 0}<span className="rfig-of">/{marked.total ?? perQuestion.length}</span>
              </span>
              <span className="rfig-lbl">{t('Correct')}</span>
            </div>
            <div className="rfig">
              <span className="rfig-val num">{attempt.duration_seconds ? durationText(attempt.duration_seconds, t) : '—'}</span>
              <span className="rfig-lbl">{t('Time taken')}</span>
            </div>
          </div>
          {attempt.band != null && (
            <BandRule current={attempt.band} target={target} size="sm" />
          )}
        </section>

        {/* ── Where the marks went ── */}
        {byType.length > 0 && (
          <section className="results-panel" aria-labelledby="rt-h">
            <h2 id="rt-h" className="results-section-title">{t('Where the marks went')}</h2>
            <TypeAccuracyChart
              rows={byType}
              limit={12}
              caption={t('Accuracy in this test, weakest task type first.')}
            />
          </section>
        )}

        <div className="results-table-wrap">
          <h2 className="results-section-title">{t('Per-question breakdown')}</h2>
          <table className="results-table" aria-label={t('Question results')}>
            <thead>
              <tr>
                <th>#</th>
                <th>{t('Your answer')}</th>
                <th>{t('Correct answer')}</th>
                <th>{t('Result')}</th>
              </tr>
            </thead>
            <tbody>
              {perQuestion.map(pq => {
                const given      = formatGiven(pq.given)
                const answerJoin = qMeta[pq.number]?.group?.type === 'choose_two' ? ' and ' : ' / '
                const answer     = Array.isArray(pq.answer) ? pq.answer.join(answerJoin) : (pq.answer ?? '—')
                return (
                  <tr key={pq.number} className={pq.correct ? 'row-correct' : 'row-wrong'}>
                    <td className="td-num">{pq.number}</td>
                    <td className="td-response">{String(given)}</td>
                    <td className="td-answer">{String(answer)}</td>
                    <td className="td-result">
                      {pq.correct
                        ? <span className="badge-correct">{t('✓ Correct')}</span>
                        : <span className="badge-wrong">{t('✗ Wrong')}</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ── Review view ─────────────────────────────────────────────────────────────

  // Map: `${sectionId}:${paraRef}` → [{ pq, meta }]
  const evidenceByPara = {}
  for (const pq of perQuestion) {
    const meta = qMeta[pq.number]
    const ev   = meta?.evidence
    if (ev?.sectionId && ev?.ref && ev?.quote) {
      const key = `${ev.sectionId}:${ev.ref}`
      if (!evidenceByPara[key]) evidenceByPara[key] = []
      evidenceByPara[key].push({ pq, meta })
    }
  }

  const activePopoverNum = popover?.item?.pq?.number ?? null

  return (
    <div className="review-page">
      <div className="review-toolbar">
        <button
          className="btn btn-outline btn-sm"
          onClick={() => { setMode('results'); setPopover(null) }}
        >
          {t('← Back to results')}
        </button>
        <span className="review-toolbar-title">{t('In-passage review')}</span>
        <div className="review-textsize" role="group" aria-label={t('Text size')}>
          <button className="review-textsize-btn" onClick={prefs.smallerText} disabled={!prefs.canShrink} aria-label={t('Decrease text size')}>A&minus;</button>
          <button className="review-textsize-btn" onClick={prefs.biggerText} disabled={!prefs.canGrow} aria-label={t('Increase text size')}>A+</button>
        </div>
        <span className="review-toolbar-score">
          {t('{raw} of {total} correct', { raw: marked.raw ?? 0, total: marked.total ?? perQuestion.length })}
        </span>
      </div>

      <div className="review-body" style={{ zoom: prefs.scale }}>
        <PassagePanelReview
          sections={sections}
          activeSection={reviewSection}
          onSectionChange={i => { setReviewSection(i); setPopover(null) }}
          evidenceByPara={evidenceByPara}
          openPopover={openPopover}
        />
        <ReviewListPanel
          perQuestion={perQuestion}
          qMeta={qMeta}
          sections={sections}
          activePopoverNum={activePopoverNum}
          openPopover={openPopover}
        />
      </div>

      {popover && (
        <ExplanationPopover
          item={popover.item}
          anchorRect={popover.anchorRect}
          onClose={closePopover}
          onAskCoach={askAboutQuestion}
        />
      )}
    </div>
  )
}
