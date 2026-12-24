import { accuracyByType, bestBands, completedAttempts } from '../analytics/progress'

// Builders for the background text sent with each question to the coach. All
// pure: rows in, plain text out.

const SKILLS = ['reading', 'listening']
const MAX_WEAK_TYPES = 4
const MAX_MISTAKES = 15
const MAX_SECTION_CHARS = 9000

const percent = n => `${Math.round(n * 100)}%`
const list = value => (Array.isArray(value) ? value.join(' / ') : value ?? '')

/** What the coach should know about the learner before they say anything. */
export function learnerProfile({ attempts, target }) {
  const best = bestBands(attempts)
  const lines = [target != null ? `Target band: ${target}.` : 'No target band set.']

  for (const skill of SKILLS) {
    const done = completedAttempts(attempts).filter(a => a.skill === skill)
    if (done.length === 0) {
      lines.push(`${skill}: no tests finished yet.`)
      continue
    }
    const weak = accuracyByType(done).slice(0, MAX_WEAK_TYPES)
      .map(t => `${t.type} ${percent(t.accuracy)} (${t.correct}/${t.total})`)
    lines.push(`${skill}: ${done.length} finished, best band ${best[skill]}.` +
      (weak.length ? ` Weakest first: ${weak.join('; ')}.` : ''))
  }
  return lines.join('\n')
}

function sectionText(section) {
  const paragraphs = section?.passage?.map(p => `[${p.ref}] ${p.text}`)
    ?? section?.transcript?.map(t => `${t.speaker ?? ''}: ${t.text}`)
    ?? []
  return paragraphs.join('\n').slice(0, MAX_SECTION_CHARS)
}

function describeQuestion(pq, meta) {
  return [
    `Question ${pq.number}${meta?.group?.instructions ? ` (${meta.group.instructions})` : ''}`,
    meta?.prompt && `Prompt: ${meta.prompt}`,
    meta?.options && `Options: ${JSON.stringify(meta.options)}`,
    `Learner's answer: ${list(pq.given) || '(left blank)'} (${pq.correct ? 'correct' : 'wrong'})`,
    `Correct answer: ${list(pq.answer)}`,
    meta?.explanation && `Explanation: ${meta.explanation}`,
    meta?.evidence?.quote && `Evidence: "${meta.evidence.quote}"`,
  ].filter(Boolean).join('\n')
}

/** One reviewed question, with the passage or transcript it came from. */
export function questionMaterial({ skill, pq, meta, sections }) {
  const text = sectionText((sections ?? []).find(s => s.id === meta?.sectionId))
  return [
    `The learner is reviewing a finished ${skill} test.`,
    describeQuestion(pq, meta),
    text && `${skill === 'listening' ? 'Transcript' : 'Passage'}:\n${text}`,
  ].filter(Boolean).join('\n\n')
}

/** Everything the learner got wrong in one finished test. */
export function mistakesMaterial({ skill, title, band, perQuestion, qMeta }) {
  const wrong = (perQuestion ?? []).filter(q => !q.correct)
  const shown = wrong.slice(0, MAX_MISTAKES).map(pq => describeQuestion(pq, qMeta?.[pq.number]))
  return [
    `The learner finished a ${skill} test${title ? ` (${title})` : ''}: band ${band ?? 'unknown'}, ${wrong.length} wrong out of ${perQuestion?.length ?? 0}.`,
    ...shown,
    wrong.length > shown.length && `(${wrong.length - shown.length} more mistakes not listed.)`,
  ].filter(Boolean).join('\n\n')
}

/** A submitted essay, with the AI marks already shown to the learner, if any. */
export function essayMaterial({ task, promptText, essay, feedback }) {
  const marks = feedback?.criteria?.map(c => `${c.name}: ${c.band}. ${c.comment}`).join('\n')
  return [
    `The learner submitted Writing ${task === 'task1' ? 'Task 1' : 'Task 2'}.`,
    `Task: ${promptText || '(not available)'}`,
    `Their answer:\n${essay}`,
    marks && `Marks they have already seen (estimated band ${feedback.estimatedBand}):\n${marks}`,
  ].filter(Boolean).join('\n\n')
}

/** questionNumber → the question, its group and its section. */
export function questionLookup(sections) {
  return Object.fromEntries((sections ?? []).flatMap(sec =>
    (sec.groups ?? []).flatMap(group =>
      (group.questions ?? []).map(q => [q.number, { ...q, sectionId: sec.id, group }]))))
}
