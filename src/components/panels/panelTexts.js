export const PASSAGE = [
  { text: 'In 1911 the town library bought forty chairs.' },
  { text: 'The effect was immediate, and it surprised' },
  { text: 'everyone who had argued against the cost.' },
  { text: 'Within a month of the chairs arriving,', isProof: true },
  { text: 'the average visit had tripled in length.', isProof: true },
  { text: 'Borrowing fell slightly, because people' },
  { text: 'were finishing books where they sat.' },
]

export const STATEMENTS = [
  { text: 'People stayed longer once there were chairs.', answer: 'True', isPlayed: true },
  { text: 'More books were borrowed that year.', answer: 'False' },
]

export const NOTES = [
  { label: 'Course starts', value: '14 March' },
  { label: 'Room', value: 'B206' },
  { label: 'Bring', value: 'a notebook' },
]

export const ESSAY = 'Some people believe that cities offer a better life than villages. In my view, both have clear strengths, but the balance depends on age. Young graduates can change jobs without moving home, while families often value space, quiet and neighbours who know their names.'

const BAR_COUNT = 56
/** Two spoken phrases with a breath between them. */
export const WAVE = Array.from({ length: BAR_COUNT }, (_, i) => {
  const phrase = Math.abs(Math.sin((i / BAR_COUNT) * Math.PI * 2.5))
  const syllable = 0.55 + 0.45 * Math.sin(i * 2.1) * Math.cos(i * 0.7)
  return Math.round(12 + 88 * phrase * syllable)
})
