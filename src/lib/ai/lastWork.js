import { supabase } from '../supabase'
import { essayMaterial, mistakesMaterial, questionLookup } from './coachContext'

/** Material for "go through my last test". Null when there is nothing finished. */
export async function lastTestMaterial(attempts, skill) {
  const last = attempts.find(a => a.skill === skill && a.submitted_at && a.band != null)
  if (!last) return null
  // Answers and explanations are released only for the learner's own finished test.
  const { data: review, error } = await supabase.rpc('get_review_content', { p_attempt_id: last.id })
  if (error) console.warn('[CDI] review content unavailable:', error.message)
  return mistakesMaterial({
    skill,
    title: [review?.book, review?.test_label].filter(Boolean).join(', '),
    band: last.band,
    perQuestion: last.marked?.perQuestion,
    qMeta: questionLookup(review?.content?.sections),
  })
}

/** Material for "go through my last essay". Null when none has been submitted. */
export async function lastEssayMaterial(user) {
  const { data: attempt, error } = await supabase
    .from('writing_attempts')
    .select('*')
    .eq('user_id', user.id)
    .neq('essay', '')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error('Could not load your last essay. Please try again.')
  if (!attempt?.essay?.trim()) return null

  const { data: prompt } = await supabase
    .from('writing_prompts')
    .select('task_type, prompt')
    .eq('id', attempt.prompt_id)
    .maybeSingle()
  return essayMaterial({ task: prompt?.task_type ?? attempt.task_type, promptText: prompt?.prompt, essay: attempt.essay })
}
