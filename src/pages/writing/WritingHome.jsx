import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { TestCard } from '../../components/TestCard'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import '../reading/ReadingHome.css'
import { LeaningPanel } from '../../components/panels/Panels'
import './WritingHome.css'

const CHART_TYPES = [
  { key: 'bar',     label: msg('Bar Chart'),       desc: msg('Compare values across categories with vertical or horizontal bars.') },
  { key: 'line',    label: msg('Line Graph'),      desc: msg('Show how values change over time with connected data points.') },
  { key: 'pie',     label: msg('Pie Chart'),       desc: msg('Illustrate proportions as segments of a whole circle.') },
  { key: 'table',   label: msg('Table'),           desc: msg('Describe patterns in data arranged in rows and columns.') },
  { key: 'map',     label: msg('Map'),             desc: msg('Describe geographical features or changes in a labelled area.') },
  { key: 'process', label: msg('Process Diagram'), desc: msg('Explain stages in a linear sequence or cyclic process.') },
  { key: 'mixed',   label: msg('Mixed'),           desc: msg('Describe a combination of two or more chart types together.') },
]

const CHART_TYPE_MAP = Object.fromEntries(CHART_TYPES.map(c => [c.key, c]))

const ESSAY_TYPES = [
  { key: 'opinion',          label: msg('Opinion'),                       desc: msg('State your position clearly and maintain it throughout the essay.') },
  { key: 'discussion',       label: msg('Discussion'),                    desc: msg('Cover both sides fairly, then give your own opinion clearly.') },
  { key: 'problem_solution', label: msg('Problem / Solution'),            desc: msg('Clearly separate the causes or problems from your suggested solutions.') },
  { key: 'adv_disadv',       label: msg('Advantages / Disadvantages'),    desc: msg('Present both sides evenhandedly; a personal opinion is not required unless asked.') },
  { key: 'outweigh',         label: msg('Do the Advantages Outweigh?'),   desc: msg('Clearly state whether the advantages or disadvantages are greater overall.') },
  { key: 'two_part',         label: msg('Two-Part Question'),             desc: msg('Answer each question separately and completely; do not merge them.') },
  { key: 'causes_effects',   label: msg('Causes and Effects'),            desc: msg('Distinguish clearly between why something is happening and what results from it.') },
  { key: 'hybrid',           label: msg('Opinion with Discussion'),       desc: msg('Discuss both perspectives but make sure your own opinion is unmistakable.') },
]

const ESSAY_TYPE_MAP = Object.fromEntries(ESSAY_TYPES.map(e => [e.key, e]))

const TASK_META = {
  task1: { ghost: '1', tag: 'Task 1', title: msg('Chart / Graph Description'), desc: msg('Describe bar charts, line graphs, pie charts, tables, maps, process diagrams, and mixed formats using factual language.'), cta: msg('≥ 150 words · ~20 min') },
  task2: { ghost: '2', tag: 'Task 2', title: msg('Essay'),                      desc: msg('Opinion, discussion, problem-solution, and advantage-disadvantage prompts. Write a well-structured academic essay.'), cta: msg('≥ 250 words · ~40 min') },
  full:  { ghost: '1+2', tag: msg('Full Test'), title: 'Task 1 + Task 2',         desc: msg('A timed 60-minute writing test with both tasks in sequence. Download a combined PDF of your responses when finished.'), cta: msg('60 min · Combined PDF') },
}

const TASK_TIPS = {
  task1: [
    msg('Spend about 20 minutes on Task 1. Aim for 150–200 words.'),
    msg('Describe the overall trend first, then support with specific data.'),
    msg('Use the annotation tools to mark up the chart as you plan your answer.'),
    msg('Do not express personal opinions — only report what the data shows.'),
  ],
  task2: [
    msg('Spend about 40 minutes on Task 2. Aim for 250–280 words.'),
    msg('Plan your essay before writing: introduction, body paragraphs, conclusion.'),
    msg('State your position clearly in the introduction.'),
    msg('Support each point with a reason and/or example from your experience.'),
    msg('Task 2 carries more marks than Task 1 — spend more time on it.'),
  ],
}

export default function WritingHome() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [selectedTask,      setSelectedTask]      = useState(null)
  const [selectedChartType, setSelectedChartType] = useState(null)
  const [prompts,           setPrompts]           = useState([])
  const [loading,           setLoading]           = useState(false)
  const [error,             setError]             = useState('')
  const [startingFullTest,  setStartingFullTest]  = useState(false)
  const [fullTests,         setFullTests]         = useState([])
  const [loadingFullTests,  setLoadingFullTests]  = useState(false)

  // Reset sub-type selection whenever the top-level task changes
  useEffect(() => {
    setSelectedChartType(null)
  }, [selectedTask])

  // Fetch published full tests when Full Test is selected
  useEffect(() => {
    if (selectedTask !== 'full') return
    setLoadingFullTests(true)
    let q = supabase
      .from('full_tests')
      .select(`
        id, test_number, title, published,
        task1:writing_prompts!full_tests_task1_prompt_id_fkey(id, chart_type),
        task2:writing_prompts!full_tests_task2_prompt_id_fkey(id, chart_type)
      `)
      .order('test_number')
    if (!import.meta.env.DEV) q = q.eq('published', true)
    q.then(({ data }) => {
      setFullTests(data ?? [])
      setLoadingFullTests(false)
    })
  }, [selectedTask]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch all prompts for the selected task (all chart types at once)
  useEffect(() => {
    if (!selectedTask || selectedTask === 'full') return
    setLoading(true)
    setError('')

    let query = supabase
      .from('writing_prompts')
      .select('id, task_type, chart_type, title, prompt, min_words, display_order, published')
      .eq('task_type', selectedTask)
      .order('display_order')
    if (!import.meta.env.DEV) query = query.eq('published', true)

    query.then(({ data, error: err }) => {
      if (err) setError(t('Could not load prompts. Please try again.'))
      else setPrompts(data ?? [])
      setLoading(false)
    })
  }, [selectedTask]) // eslint-disable-line react-hooks/exhaustive-deps

  // Count prompts per chart type
  const chartTypeCounts = useMemo(() => {
    const counts = {}
    for (const p of prompts) {
      if (p.chart_type) counts[p.chart_type] = (counts[p.chart_type] || 0) + 1
    }
    return counts
  }, [prompts])

  // Filter prompts to the selected chart type
  const displayedPrompts = useMemo(() =>
    selectedChartType ? prompts.filter(p => p.chart_type === selectedChartType) : prompts
  , [prompts, selectedChartType])

  async function handleStartFullTest(ft) {
    if (startingFullTest) return
    setStartingFullTest(true)
    try {
      const { data: sess } = await supabase
        .from('full_test_sessions')
        .insert({
          user_id:        user.id,
          full_test_id:   ft.id,
          task1_prompt_id: ft.task1.id,
          task2_prompt_id: ft.task2.id,
        })
        .select('id')
        .single()
      if (!sess) { alert(t('Could not create test session.')); return }
      navigate(`/writing/full-test/exam/${sess.id}`)
    } catch {
      alert(t('Something went wrong. Please try again.'))
    } finally {
      setStartingFullTest(false)
    }
  }

  // ── Level 1: Writing landing ──────────────────────────────────────────────
  if (selectedTask === null) {
    return (
      <div className="wh-page wh-page--wide" data-skill="writing">
        <header className="rh-header rh-header--object skill-block--writing">
          <h1 className="rh-title">{t('Writing')}</h1>
          <p className="rh-subtitle">
            {t('Select a task type to begin. Each type targets a distinct IELTS writing skill.')}
          </p>
          <LeaningPanel skill="writing" />
        </header>

        <div className="wh-task-landing">
          {Object.entries(TASK_META).map(([key, meta]) => (
            <button key={key} className="wh-task-hero" onClick={() => setSelectedTask(key)}>
              <span className="wh-th-ghost" aria-hidden="true">{meta.ghost}</span>
              <div className="wh-th-title">{t(meta.title)}</div>
              <div className="wh-th-desc">{t(meta.desc)}</div>
              <div className="wh-th-cta">{t(meta.cta)} →</div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  // ── Level 2 (Task 1): Chart type selection ────────────────────────────────
  if (selectedTask === 'task1' && selectedChartType === null) {
    return (
      <div className="wh-page wh-page--wide" data-skill="writing">
        <button className="rh-back-btn" onClick={() => setSelectedTask(null)}>{t('← Writing')}</button>

        <header className="rh-header">
          <div className="wh-task-tag">Task 1</div>
          <h1 className="rh-title">{t('Chart / Graph Description')}</h1>
          <p className="rh-subtitle">{t('Choose a chart type to see available prompts.')}</p>
        </header>

        <div className="wh-ct-grid">
          {CHART_TYPES.map(ct => {
            const count = chartTypeCounts[ct.key] ?? 0
            return (
              <button
                key={ct.key}
                className={`wh-ct-card ${count === 0 ? 'wh-ct-empty' : ''}`}
                onClick={() => count > 0 && setSelectedChartType(ct.key)}
                aria-disabled={count === 0}
              >
                <div className="wh-ct-name">{t(ct.label)}</div>
                <div className="wh-ct-desc">{t(ct.desc)}</div>
                {!loading && (
                  <div className="wh-ct-count">
                    {count > 0 ? `${t('{n} prompts', { n: count })} →` : t('Coming soon')}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        <div className="rh-tips">
          <h2 className="rh-tips-title">{t('Task 1 tips')}</h2>
          <ul className="rh-tips-list">
            {TASK_TIPS.task1.map((tip, i) => <li key={i}>{t(tip)}</li>)}
          </ul>
        </div>
      </div>
    )
  }

  // ── Level 3 (Task 1): Prompts for selected chart type ─────────────────────
  if (selectedTask === 'task1' && selectedChartType !== null) {
    const ct = CHART_TYPE_MAP[selectedChartType]
    return (
      <div className="wh-page wh-page--wide" data-skill="writing">
        <button className="rh-back-btn" onClick={() => setSelectedChartType(null)}>
          {t('← All chart types')}
        </button>

        <header className="rh-header">
          <div className="wh-task-tag">Task 1 — {t(ct.label)}</div>
          <h1 className="rh-title">{t(ct.label)}</h1>
          <p className="rh-subtitle">{t(ct.desc)}</p>
        </header>

        {error && <p className="rh-error" role="alert">{t(error)}</p>}

        {loading ? (
          <div className="rh-loading" aria-live="polite">{t('Loading prompts…')}</div>
        ) : displayedPrompts.length === 0 ? (
          <div className="rh-empty">
            <p className="rh-empty-title">{t('No {type} prompts yet', { type: t(ct.label) })}</p>
            <p className="rh-empty-body">{t('This category is coming soon. Check back later.')}</p>
          </div>
        ) : (
          <div className="test-grid">
            {displayedPrompts.map((p, i) => (
              <TestCard
                key={p.id}
                title={`${t(ct.label)} ${i + 1}${import.meta.env.DEV && !p.published ? '  ·  DRAFT' : ''}`}
                status="notdone"
                items={[`Task 1 — ${t(ct.label)}`]}
                meta={t('Minimum {n} words · ~20 min', { n: p.min_words })}
                ctaLabel={t('Start')}
                onStart={() => navigate(`/writing/task1/exam/${p.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Level 2 (Task 2): Essay type selection ───────────────────────────────
  if (selectedTask === 'task2' && selectedChartType === null) {
    return (
      <div className="wh-page wh-page--wide" data-skill="writing">
        <button className="rh-back-btn" onClick={() => setSelectedTask(null)}>{t('← Writing')}</button>

        <header className="rh-header">
          <div className="wh-task-tag">Task 2</div>
          <h1 className="rh-title">{t('Essay')}</h1>
          <p className="rh-subtitle">{t('Choose an essay type to see available prompts.')}</p>
        </header>

        <div className="wh-ct-grid">
          {ESSAY_TYPES.map(et => {
            const count = chartTypeCounts[et.key] ?? 0
            return (
              <button
                key={et.key}
                className={`wh-ct-card ${count === 0 ? 'wh-ct-empty' : ''}`}
                onClick={() => count > 0 && setSelectedChartType(et.key)}
                aria-disabled={count === 0}
              >
                <div className="wh-ct-name">{t(et.label)}</div>
                <div className="wh-ct-desc">{t(et.desc)}</div>
                {!loading && (
                  <div className="wh-ct-count">
                    {count > 0 ? `${t('{n} prompts', { n: count })} →` : t('Coming soon')}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        <div className="rh-tips">
          <h2 className="rh-tips-title">{t('Task 2 tips')}</h2>
          <ul className="rh-tips-list">
            {TASK_TIPS.task2.map((tip, i) => <li key={i}>{t(tip)}</li>)}
          </ul>
        </div>
      </div>
    )
  }

  // ── Level 3 (Task 2): Prompts for selected essay type ─────────────────────
  if (selectedTask === 'task2' && selectedChartType !== null) {
    const et = ESSAY_TYPE_MAP[selectedChartType]
    return (
      <div className="wh-page wh-page--wide" data-skill="writing">
        <button className="rh-back-btn" onClick={() => setSelectedChartType(null)}>
          {t('← All essay types')}
        </button>

        <header className="rh-header">
          <div className="wh-task-tag">Task 2 — {t(et.label)}</div>
          <h1 className="rh-title">{t(et.label)}</h1>
          <p className="rh-subtitle">{t(et.desc)}</p>
        </header>

        {error && <p className="rh-error" role="alert">{t(error)}</p>}

        {loading ? (
          <div className="rh-loading" aria-live="polite">{t('Loading prompts…')}</div>
        ) : displayedPrompts.length === 0 ? (
          <div className="rh-empty">
            <p className="rh-empty-title">{t('No {type} prompts yet', { type: t(et.label) })}</p>
            <p className="rh-empty-body">{t('This category is coming soon. Check back later.')}</p>
          </div>
        ) : (
          <div className="test-grid">
            {displayedPrompts.map((p, i) => (
              <TestCard
                key={p.id}
                title={`${t(et.label)} ${i + 1}${import.meta.env.DEV && !p.published ? '  ·  DRAFT' : ''}`}
                status="notdone"
                items={[`Task 2 — ${t(et.label)}`]}
                meta={t('Minimum {n} words · ~40 min', { n: p.min_words })}
                ctaLabel={t('Start')}
                onStart={() => navigate(`/writing/task2/exam/${p.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Level 2: Full Test — test list ───────────────────────────────────────
  return (
    <div className="wh-page wh-page--wide" data-skill="writing">
      <button className="rh-back-btn" onClick={() => setSelectedTask(null)}>{t('← Writing')}</button>

      <header className="rh-header">
        <div className="wh-task-tag">{t(TASK_META.full.tag)}</div>
        <h1 className="rh-title">{TASK_META.full.title}</h1>
        <p className="rh-subtitle">
          {t('Choose a test to begin. Each test includes Task 1 (chart) + Task 2 (essay) with a shared 60-minute timer.')}
        </p>
      </header>

      {loadingFullTests ? (
        <div className="rh-loading" aria-live="polite">{t('Loading tests…')}</div>
      ) : fullTests.length === 0 ? (
        <div className="rh-empty">
          <p className="rh-empty-title">{t('No full tests available yet')}</p>
          <p className="rh-empty-body">{t('Full tests are coming soon. Check back later.')}</p>
        </div>
      ) : (
        <div className="test-grid">
          {fullTests.map(ft => {
            const isDraft = import.meta.env.DEV && !ft.published
            return (
              <TestCard
                key={ft.id}
                title={(ft.title || `${t('Full Test')} ${ft.test_number}`) + (isDraft ? '  ·  DRAFT' : '')}
                status="notdone"
                items={['Task 1', 'Task 2']}
                meta={t('60 min · ≥ 150 words + ≥ 250 words')}
                ctaLabel={startingFullTest ? '…' : t('Start')}
                disabled={startingFullTest}
                onStart={() => handleStartFullTest(ft)}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
