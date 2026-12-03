// Shows quiz content in the student's language. The server sends every question in English
// plus its translations; options are in the same order in every language, so answers
// (stored as option numbers) stay valid when the language changes.
import { nameIn } from '../../i18n/curriculumNames'

export function localizeQuestion(q, lang) {
  const english = {
    question: q.question,
    options: q.options,
    explanation: q.explanation,
    concept: q.concept,
    lang: 'en',
    missing: false,
    explanationMissing: false,
  }
  if (lang === 'en') return english

  const tr = q.translations?.[lang]
  // Without a translation the English question is shown, never an empty one.
  if (!tr?.question || tr.options?.length !== q.options.length) {
    return { ...english, concept: nameIn(q.concept, lang), missing: true }
  }
  return {
    question: tr.question,
    options: q.options.map((option, i) => tr.options[i] || option),
    explanation: tr.explanation || q.explanation,
    concept: tr.concept || nameIn(q.concept, lang),
    lang,
    missing: false,
    explanationMissing: Boolean(q.explanation && !tr.explanation),
  }
}

// Concept names for the analysis. Names that came with a question's translation (new AI
// questions) are used first, then the built-in list.
export function conceptNamer(review, lang) {
  const fromQuestions = new Map()
  for (const q of review || []) {
    const translated = q.translations?.[lang]?.concept
    if (translated) fromQuestions.set(q.concept, translated)
  }
  return (concept) => fromQuestions.get(concept) || nameIn(concept, lang)
}
