import { msg } from '../../i18n/translate'

export const VERDICTS = ['True', 'False', 'Not given']

export const PASSAGE = [
  'When the reading room opened in 1907, visitors could borrow a lamp but not a chair.',
  'Most people read standing, and the average visit lasted under twenty minutes.',
  'Chairs were added four years later, and within a month the average visit had tripled.',
]

// `evidence` is the index of the passage sentence that settles the question.
export const QUESTIONS = [
  {
    statement: 'People stayed longer once there was somewhere to sit.',
    answer: 'True',
    evidence: 2,
    why: msg('Chairs arrived and the average visit tripled. The statement says the same thing in other words.'),
  },
  {
    statement: 'Seating was available on the day the reading room opened.',
    answer: 'False',
    evidence: 0,
    why: msg('Visitors could borrow a lamp “but not a chair”. The passage says the opposite.'),
  },
  {
    statement: 'Visitors had to pay to borrow a lamp.',
    answer: 'Not given',
    evidence: 0,
    why: msg('Lamps could be borrowed, but the passage never mentions a price. That makes it not given, rather than false.'),
  },
]
