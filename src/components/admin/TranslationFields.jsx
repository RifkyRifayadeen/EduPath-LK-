// Shared by AI draft review and Manage Quizzes: the Sinhala and Tamil text of one question.
// Options are numbered like the English ones, so the correct answer is the same in every language.
import './translations.css'

export const TRANSLATION_LANGUAGES = [['si', 'Sinhala'], ['ta', 'Tamil']]

// Editable form state for both languages, from whatever translations exist.
export function translationForm(translations, optionCount) {
  return Object.fromEntries(TRANSLATION_LANGUAGES.map(([code]) => {
    const t = translations?.[code]
    return [code, {
      question: t?.question || '',
      options: Array.from({ length: optionCount }, (_, i) => t?.options?.[i] || ''),
      explanation: t?.explanation || '',
      concept: t?.concept || '',
    }]
  }))
}

export default function TranslationFields({ english, value, onChange }) {
  const set = (code, changes) => onChange({ ...value, [code]: { ...value[code], ...changes } })

  return TRANSLATION_LANGUAGES.map(([code, label]) => {
    const t = value[code]
    return (
      <fieldset className="tr-fields" key={code}>
        <legend>{label}</legend>
        <label>
          Question
          <textarea lang={code} rows={2} value={t.question} onChange={(e) => set(code, { question: e.target.value })} />
        </label>
        {t.options.map((option, i) => (
          <label key={i}>
            <span>Option {i + 1}: <span className="muted" lang="en">{english.options[i]}</span></span>
            <input
              type="text"
              lang={code}
              value={option}
              onChange={(e) => set(code, { options: t.options.map((o, j) => (j === i ? e.target.value : o)) })}
            />
          </label>
        ))}
        <label>
          Explanation
          <textarea lang={code} rows={2} value={t.explanation} onChange={(e) => set(code, { explanation: e.target.value })} />
        </label>
        <label>
          Concept (optional)
          <input type="text" lang={code} value={t.concept} onChange={(e) => set(code, { concept: e.target.value })} />
        </label>
      </fieldset>
    )
  })
}
