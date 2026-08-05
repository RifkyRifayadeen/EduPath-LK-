import { mockLearningPath } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

export default function LearningPath() {
  const { t } = useLanguage()
  return (
    <div className="card">
      <h2>{t('learningPath.title')}</h2>
      <p className="muted">{t('learningPath.subtitle')}</p>
      <table className="data-table">
        <thead>
          <tr>
            <th>{t('common.subject')}</th>
            <th>{t('common.topic')}</th>
            <th>{t('common.subtopic')}</th>
            <th>{t('common.priority')}</th>
            <th>Recommended Hours</th>
          </tr>
        </thead>
        <tbody>
          {mockLearningPath.map((p) => (
            <tr key={p.id}>
              <td>{p.subject}</td>
              <td>{p.topic}</td>
              <td>{p.subtopic}</td>
              <td><span className={`badge badge-${p.priority.toLowerCase()}`}>{p.priority}</span></td>
              <td>{p.studyHours} {t('common.hours')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
