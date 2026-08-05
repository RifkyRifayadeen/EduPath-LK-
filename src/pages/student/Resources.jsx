import { useState } from 'react'
import { mockResources } from '../../mockData'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

const TYPE_META = {
  Video: { badgeClass: 'badge-video', icon: '▶', actionKey: 'watchVideo' },
  Notes: { badgeClass: 'badge-notes', icon: '📄', actionKey: 'viewNotes' },
  'Past Paper': { badgeClass: 'badge-pastpaper', icon: '📄', actionKey: 'openPastPaper' },
}

const SOURCE_LABEL_KEY = { manual: 'sourceManual', api: 'sourceApi', ai_generated: 'sourceAiGenerated' }

// Corner icon reflects the resource's language, not its source: English content is
// treated as international (globe), Sinhala/Tamil content is flagged as local (LK).
function languageIcon(langCode) {
  return langCode === 'en' ? '🌐' : 'LK'
}

export default function Resources() {
  const { t } = useLanguage()
  const [langFilter, setLangFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')

  // Only approved resources reach students — pending AI-searched/AI-generated items
  // sit in the admin approval queue until reviewed.
  const approved = mockResources.filter((r) => r.status === 'approved')

  const visible = approved.filter((r) => {
    if (langFilter !== 'all' && r.language !== langFilter) return false
    if (typeFilter !== 'all' && r.type !== typeFilter) return false
    if (search.trim() && !r.title.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  const typeFilters = [
    { value: 'all', label: t('resources.all') },
    { value: 'Video', label: t('resources.video') },
    { value: 'Notes', label: t('resources.notes') },
    { value: 'Past Paper', label: t('resources.pastPaper') },
  ]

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
          const type = TYPE_META[r.type]
          const sourceLabel = t(`resources.${SOURCE_LABEL_KEY[r.source]}`)
          return (
            <div className="resource-card-v2" key={r.id}>
              <div className="resource-card-top">
                <span className={`badge ${type.badgeClass}`}>{r.type}</span>
                <span className="resource-source-icon" title={sourceLabel}>{languageIcon(r.language)}</span>
              </div>
              <h4 className="resource-card-title">{r.title}</h4>
              <div className="resource-meta-row">
                <span>{r.subject}</span>
                <span>{languageOptions.find((l) => l.code === r.language)?.label}</span>
              </div>
              <div className="resource-meta-row">
                <span>{r.subtopic}</span>
                <span>{sourceLabel}</span>
              </div>
              <button className="resource-action-btn">{type.icon} {t(`resources.${type.actionKey}`)}</button>
            </div>
          )
        })}
        {visible.length === 0 && <p className="muted">{t('resources.noResults')}</p>}
      </div>
    </div>
  )
}
