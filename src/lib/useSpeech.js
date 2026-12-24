import { useCallback, useEffect, useRef, useState } from 'react'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
const RATE = 0.95

export const canSpeak = Boolean(synth && window.SpeechSynthesisUtterance)

function englishVoice() {
  const voices = synth.getVoices()
  return voices.find(v => v.lang.replace('_', '-') === 'en-GB') ?? voices.find(v => v.lang.startsWith('en')) ?? null
}

/** Reads text aloud with the browser's own English voice. */
export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const runRef = useRef(0)

  const stop = useCallback(() => {
    runRef.current += 1
    synth?.cancel()
    setIsSpeaking(false)
  }, [])

  const speak = useCallback((text) => {
    const run = ++runRef.current
    synth.cancel()
    // Chrome cuts off long utterances, so queue the script a sentence at a time
    const sentences = text.match(/[^.!?]+[.!?]*["'”’]*\s*/g) ?? [text]
    const voice = englishVoice()
    const finish = () => { if (run === runRef.current) setIsSpeaking(false) }
    setIsSpeaking(true)
    sentences.forEach((sentence, i) => {
      const line = new SpeechSynthesisUtterance(sentence)
      line.lang = 'en-GB'
      line.rate = RATE
      if (voice) line.voice = voice
      if (i === sentences.length - 1) line.onend = finish
      line.onerror = finish
      synth.speak(line)
    })
  }, [])

  useEffect(() => () => { if (runRef.current > 0) synth?.cancel() }, [])

  return { isSpeaking, speak, stop }
}
