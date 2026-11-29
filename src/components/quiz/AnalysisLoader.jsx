import { useEffect, useState } from 'react'
import { useLanguage } from '../../LanguageContext'

const STEPS = ['checking', 'scoring', 'gaps', 'plan']

// Shown while the AI engine analyses the answers.
export default function AnalysisLoader() {
  const { t } = useLanguage()
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 400)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="card qa-loader" role="status">
      <div className="qa-spinner" aria-hidden="true" />
      <h3>{t('qa.loaderTitle')}</h3>
      <ul className="qa-loader-steps">
        {STEPS.map((key, i) => (
          <li key={key} className={i < step ? 'done' : i === step ? 'current' : ''}>{t(`qa.loader.${key}`)}</li>
        ))}
      </ul>
    </div>
  )
}
