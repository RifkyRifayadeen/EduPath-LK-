import { useLanguage } from '../LanguageContext'
import { languageOptions } from '../i18n/translations'
import loginBg from '../assets/login-bg.png'

export default function AuthShell({ children }) {
  const { lang, changeLanguage, t } = useLanguage()

  return (
    <div className="auth-diag-page" style={{ backgroundImage: `url(${loginBg})` }}>
      <div className="auth-diag-shade" />
      <div className="auth-diag-panel" />

      <div className="auth-diag-lang-pills">
        {languageOptions.map((l) => (
          <button
            type="button"
            key={l.code}
            className={'auth-diag-lang-pill' + (lang === l.code ? ' active' : '')}
            onClick={() => changeLanguage(l.code)}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="auth-diag-quote">
        <p className="auth-diag-quote-text">
          "The AI showed me exactly<br />what to study next."
        </p>
        <div className="auth-diag-quote-author">— Kavindu Perera</div>
        <div className="auth-diag-quote-role">O/L Student, {t('brand')}</div>
      </div>

      <div className="auth-diag-card">{children}</div>
    </div>
  )
}
