// The quick follow-up buttons speak the language the chat is in, which can
// differ from the language of the page.

const CYRILLIC = /[\u0400-\u04FF]/g
const LETTERS = /\p{L}/gu
const UZBEK_CYRILLIC = /[ўқғҳ]/i
const UZBEK_WORDS = /(?<!\p{L})(va|bu|uchun|bilan|siz|yoki|emas|kerak|savol|javob|qanday|nima|men|ham|keling|agar)(?!\p{L})/giu
const MIN_CYRILLIC_SHARE = 0.3
const MIN_UZBEK_WORDS = 2

const count = (text, pattern) => text.match(pattern)?.length ?? 0

/** @returns {'en'|'uz'|'uz-Cyrl'|'ru'} */
export function replyLanguage(text) {
  if (count(text, CYRILLIC) / Math.max(1, count(text, LETTERS)) > MIN_CYRILLIC_SHARE) {
    return UZBEK_CYRILLIC.test(text) ? 'uz-Cyrl' : 'ru'
  }
  return count(text, UZBEK_WORDS) >= MIN_UZBEK_WORDS ? 'uz' : 'en'
}

export const FOLLOW_UPS = {
  en: ['Explain it more simply', 'Give me another example', 'Quiz me on this'],
  uz: ['Soddaroq tushuntiring', 'Yana bir misol keltiring', 'Shu mavzuda savol bering'],
  'uz-Cyrl': ['Соддароқ тушунтиринг', 'Яна бир мисол келтиринг', 'Шу мавзуда савол беринг'],
  ru: ['Объясни проще', 'Приведи ещё пример', 'Проверь меня по этой теме'],
}
