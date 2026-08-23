import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

const TYPE_META = {
  video: { label: 'Video', badgeClass: 'badge-video', actionKey: 'watchVideo' },
  notes: { label: 'Notes', badgeClass: 'badge-notes', actionKey: 'viewNotes' },
  pastPaper: { label: 'Past Paper', badgeClass: 'badge-pastpaper', actionKey: 'openPastPaper' },
}

const SOURCE_LABEL_KEY = { manual: 'sourceManual', api: 'sourceApi', ai_generated: 'sourceAiGenerated' }

function languageIcon(langCode) {
  return langCode === 'en' ? 'EN' : 'LK'
}

export default function Resources() {
  const { t } = useLanguage()
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [langFilter, setLangFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [openNotes, setOpenNotes] = useState(null)

  useEffect(() => {
    // Only approved resources reach students — pending AI-searched/AI-generated items
    // sit in the admin approval queue until reviewed.
    api.getResources({ status: 'approved' })
      .then(setResources)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const visible = resources.filter((r) => {
    if (langFilter !== 'all' && r.language !== langFilter) return false
    if (typeFilter !== 'all' && r.type !== typeFilter) return false
    if (search.trim() && !r.title.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  const typeFilters = [
    { value: 'all', label: t('resources.all') },
    { value: 'video', label: t('resources.video') },
    { value: 'notes', label: t('resources.notes') },
    { value: 'pastPaper', label: t('resources.pastPaper') },
  ]

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  return (
    <div>
      <h2>{t('resources.title')}</h2>
      <p className="muted resources-subtitle">{t('resources.subtitle')}</p>

      <div className="resources-toolbar">
        <div className="filter-chips">
          {typeFilters.map((f) => (
            <button
              key={f.value}
              className={'filter-chip' + (typeFilter === f.value ? ' active' : '')}
              onClick={() => setTypeFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          className="resources-search"
          placeholder={t('resources.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={langFilter} onChange={(e) => setLangFilter(e.target.value)} className="resources-lang-select">
          <option value="all">{t('resources.allLanguages')}</option>
          {languageOptions.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="resource-grid">
        {visible.map((r) => {
          const type = TYPE_META[r.type] || TYPE_META.notes
          const sourceLabel = t(`resources.${SOURCE_LABEL_KEY[r.source] || 'sourceManual'}`)
          return (
            <div className="resource-card-v2" key={r.id}>
              <div className="resource-card-top">
                <span className={`badge ${type.badgeClass}`}>{type.label}</span>
                <span className="resource-source-icon" title={sourceLabel}>{languageIcon(r.language)}</span>
              </div>
              <h4 className="resource-card-title">{r.title}</h4>
              <div className="resource-meta-row">
                <span>{r.subjectName}</span>
                <span>{languageOptions.find((l) => l.code === r.language)?.label}</span>
              </div>
              <div className="resource-meta-row">
                <span>{r.subtopicName}</span>
                <span>{sourceLabel}</span>
              </div>
              {r.content ? (
                <button className="resource-action-btn" onClick={() => setOpenNotes(openNotes === r.id ? null : r.id)}>
                  {openNotes === r.id ? 'Hide Notes' : t(`resources.${type.actionKey}`)}
                </button>
              ) : (
                <a className="resource-action-btn" href={r.url || '#'} target="_blank" rel="noreferrer" style={{ display: 'inline-block', textAlign: 'center' }}>
                  {t(`resources.${type.actionKey}`)}
                </a>
              )}
              {openNotes === r.id && r.content && (
                <p className="muted" style={{ whiteSpace: 'pre-wrap', marginTop: 10, fontSize: 13 }}>{r.content}</p>
              )}
            </div>
          )
        })}
        {visible.length === 0 && <p className="muted">{t('resources.noResults')}</p>}
      </div>
    </div>
  )
}
