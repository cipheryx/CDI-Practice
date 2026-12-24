import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Finished Reading + Listening attempts, newest first. Unfinished ones carry no
 *  band and would sort first, crowding real results out of the limit. */
export async function fetchAttempts(userId, limit = 60) {
  const { data, error } = await supabase
    .from('attempts')
    .select('id, skill, submitted_at, band, raw_score, duration_seconds, marked')
    .eq('user_id', userId)
    .not('submitted_at', 'is', null)
    .order('submitted_at', { ascending: false })
    .limit(limit)
  if (error) console.warn('[CDI] could not load attempts:', error.message)
  return data ?? []
}

/**
 * A candidate's Reading + Listening attempts, newest first.
 *
 * Shared by the dashboard and the coach so both read the same rows the same
 * way. `marked` carries the per-question and per-type breakdown recorded at
 * submit time.
 */
export function useAttempts(user, limit = 60) {
  const userId = user?.id
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) { setLoading(false); return }
    let cancelled = false
    setLoading(true)

    fetchAttempts(userId, limit).then(rows => {
      if (cancelled) return
      setAttempts(rows)
      setLoading(false)
    })

    return () => { cancelled = true }
  }, [userId, limit])

  return { attempts, loading }
}
