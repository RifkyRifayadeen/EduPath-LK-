import { useLanguage } from '../../LanguageContext'
import { useChooseLanguage } from '../../useChooseLanguage'
import { languageOptions } from '../../i18n/translations'

// One tap changes the whole quiz page. Answers and progress are not touched.
export default function LanguageSwitch() {
  const { lang, t } = useLanguage()
  const choose = useChooseLanguage()
  return (
    <div className="qa-lang">
      <div className="card qa-lang-card" role="group" aria-label={t('qa.quizLanguage')}>
        <span className="qa-lang-label">{t('qa.quizLanguage')}</span>
        <div className="qa-segmented qa-lang-options">
          {languageOptions.map((option) => (
            <button
              key={option.code}
              type="button"
              lang={option.code}
              className={`qa-segment${lang === option.code ? ' active' : ''}`}
              aria-pressed={lang === option.code}
              onClick={() => choose(option.code)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
