import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { projectsAPI, usersAPI, configAPI } from '../services/api'

/* ── Icon helpers (same pattern as other pages) ─── */
const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i
    className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
    style={{ fontSize: size, color, lineHeight: 1, display: 'inline-flex', alignItems: 'center', flexShrink: 0, ...s }}
  />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i
    className={`fi fi-brands-${n}`}
    style={{ fontSize: size, color, lineHeight: 1, display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
  />
)

/* ── Language metadata ─────────────────────────── */
const LANG_META = {
  python:     { brand: 'python',     color: '#3B82F6', label: 'Python'     },
  javascript: { brand: 'javascript', color: '#F59E0B', label: 'JavaScript' },
  html:       { brand: 'html5',      color: '#F97316', label: 'HTML'       },
  react:      { brand: 'react',      color: '#61DAFB', label: 'React'      },
  cpp:        { fi:    'code',        color: '#A897C8', label: 'C++'        },
  java:       { brand: 'java',       color: '#EF4444', label: 'Java'       },
  arabic:     { fi:    'keyboard',   color: '#D4AF37', label: 'عربي'       },
  api:        { fi:    'code',        color: '#8B5CF6', label: 'REST API'   },
}

function LangIcon({ lang, size = 14 }) {
  const m = LANG_META[lang]
  if (!m) return <Fi n="code" size={size} color="#C2A0FD" />
  return m.brand
    ? <FiBrand n={m.brand} size={size} color={m.color} />
    : <Fi n={m.fi} size={size} color={m.color} />
}

/* ── Templates loaded from API ─────────────────── */

/* ── Filter tabs ───────────────────────────────── */
const FILTER_TABS = [
  { id: 'all',        labelAr: 'الكل',       labelEn: 'All',        fi: 'grid',         color: 'var(--clr-primary)' },
  { id: 'python',     labelAr: 'Python',     labelEn: 'Python',     brand: 'python',    color: '#3B82F6' },
  { id: 'javascript', labelAr: 'JavaScript', labelEn: 'JavaScript', brand: 'javascript',color: '#F59E0B' },
  { id: 'html',       labelAr: 'HTML',       labelEn: 'HTML',       brand: 'html5',     color: '#F97316' },
  { id: 'react',      labelAr: 'React',      labelEn: 'React',      brand: 'react',     color: '#61DAFB' },
  { id: 'cpp',        labelAr: 'C++',        labelEn: 'C++',        fi: 'code',         color: '#A897C8' },
  { id: 'java',       labelAr: 'Java',       labelEn: 'Java',       brand: 'java',      color: '#EF4444' },
]

/* ── Skeleton card ─────────────────────────────── */
function SkeletonCard() {
  return (
    <div
      className="card"
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 220 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={skeletonStyle({ width: 32, height: 32, borderRadius: '50%' })} />
        <div style={{ flex: 1 }}>
          <div style={skeletonStyle({ width: '60%', height: 14, borderRadius: 4, marginBottom: 6 })} />
          <div style={skeletonStyle({ width: '40%', height: 11, borderRadius: 4 })} />
        </div>
      </div>
      <div style={skeletonStyle({ width: '100%', height: 70, borderRadius: 6 })} />
      <div style={skeletonStyle({ width: '80%', height: 13, borderRadius: 4 })} />
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <div style={skeletonStyle({ width: 50, height: 26, borderRadius: 99 })} />
        <div style={skeletonStyle({ width: 50, height: 26, borderRadius: 99 })} />
      </div>
    </div>
  )
}

function skeletonStyle(extra = {}) {
  return {
    background: 'linear-gradient(90deg, var(--clr-card) 25%, var(--clr-card-hover) 50%, var(--clr-card) 75%)',
    backgroundSize: '200% 100%',
    animation: 'shimmer 1.4s infinite',
    ...extra,
  }
}

/* ── Delete confirmation modal ─────────────────── */
function DeleteModal({ project, onConfirm, onCancel, t }) {
  return (
    <div style={overlayStyle}>
      <div
        className="card"
        style={{ padding: 32, maxWidth: 420, width: '90%', textAlign: 'center', position: 'relative' }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'rgba(255,0,128,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <Fi n="trash" size={22} color="var(--clr-red)" />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8 }}>
          {t('حذف المشروع؟', 'Delete Project?')}
        </h3>
        <p style={{ color: 'var(--clr-text-secondary)', fontSize: '0.9rem', marginBottom: 24 }}>
          {t(
            `سيتم حذف "${project?.title_ar || project?.title_en || project?.title}" نهائياً ولا يمكن استعادته.`,
            `"${project?.title_ar || project?.title_en || project?.title}" will be permanently deleted and cannot be recovered.`
          )}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button
            className="btn btn-ghost"
            style={{ minWidth: 110 }}
            onClick={onCancel}
          >
            {t('إلغاء', 'Cancel')}
          </button>
          <button
            className="btn"
            style={{
              minWidth: 110,
              background: 'var(--clr-red)',
              color: '#fff',
              border: 'none',
            }}
            onClick={onConfirm}
          >
            {t('حذف', 'Delete')}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── New Project modal ─────────────────────────── */
function NewProjectModal({ onClose, onCreate, t, loading, templates = [] }) {
  const [selected, setSelected] = useState(null)
  const [title, setTitle] = useState('')
  const [titleError, setTitleError] = useState('')

  const handleCreate = () => {
    if (!title.trim()) {
      setTitleError(t('الاسم مطلوب', 'Title is required'))
      return
    }
    if (!selected) {
      return
    }
    setTitleError('')
    onCreate({ title: title.trim(), template: selected })
  }

  return (
    <div style={overlayStyle} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="card"
        style={{
          padding: 32,
          maxWidth: 620,
          width: '95%',
          maxHeight: '90vh',
          overflow: 'auto',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Fi n="plus-circle" size={20} color="var(--clr-primary)" />
            {t('مشروع جديد', 'New Project')}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--clr-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              padding: 4,
            }}
          >
            <Fi n="cross" size={18} />
          </button>
        </div>

        {/* Title input */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--clr-text-secondary)', display: 'block', marginBottom: 6 }}>
            {t('اسم المشروع', 'Project Name')}
          </label>
          <input
            className="input"
            placeholder={t('أدخل اسم المشروع...', 'Enter project name...')}
            value={title}
            onChange={(e) => { setTitle(e.target.value); setTitleError('') }}
            autoFocus
          />
          {titleError && (
            <p style={{ color: 'var(--clr-red)', fontSize: '0.8rem', marginTop: 4 }}>{titleError}</p>
          )}
        </div>

        {/* Templates grid */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--clr-text-secondary)', display: 'block', marginBottom: 12 }}>
            {t('اختر قالباً', 'Choose a Template')}
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
            {templates.map((tpl) => {
              tpl = { ...tpl, id: tpl.id, lang: tpl.lang, nameAr: tpl.name_ar, nameEn: tpl.name_en, descAr: tpl.desc_ar, descEn: tpl.desc_en, code: tpl.code }
              const isSelected = selected?.id === tpl.id
              const meta = LANG_META[tpl.lang]
              return (
                <button
                  key={tpl.id}
                  onClick={() => setSelected(tpl)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: 14,
                    background: isSelected ? 'var(--clr-primary-dim)' : 'var(--clr-surface)',
                    border: `1.5px solid ${isSelected ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                    borderRadius: 'var(--r-md)',
                    cursor: 'pointer',
                    transition: 'all var(--t-normal)',
                    textAlign: 'start',
                    fontFamily: 'inherit',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = 'var(--clr-border-glow)'
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = 'var(--clr-border)'
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 'var(--r-sm)',
                      background: `${meta?.color || '#D4AF37'}22`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <LangIcon lang={tpl.lang} size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: isSelected ? 'var(--clr-primary)' : 'var(--clr-text-primary)' }}>
                      {t(tpl.nameAr, tpl.nameEn)}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)', marginTop: 2 }}>
                      {t(tpl.descAr, tpl.descEn)}
                    </div>
                  </div>
                  {isSelected && (
                    <Fi n="check-circle" solid size={14} color="var(--clr-primary)" style={{ marginTop: 'auto', alignSelf: 'flex-end' }} />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose} disabled={loading}>
            {t('إلغاء', 'Cancel')}
          </button>
          <button
            className="btn btn-primary"
            onClick={handleCreate}
            disabled={loading || !selected}
            style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: !selected ? 0.6 : 1 }}
          >
            {loading ? (
              <>
                <Fi n="spinner" size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                {t('جارٍ الإنشاء...', 'Creating...')}
              </>
            ) : (
              <>
                <Fi n="plus" size={14} />
                {t('إنشاء المشروع', 'Create Project')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.7)',
  backdropFilter: 'blur(4px)',
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
}

/* ── Project card ──────────────────────────────── */
function ProjectCard({ project, t, onDelete, onOpen }) {
  const [hovered, setHovered] = useState(false)
  const meta = LANG_META[project.language] || { fi: 'code', color: '#888', label: project.language || 'Code' }

  const formattedDate = project.created_at
    ? new Date(project.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : t('تاريخ غير معروف', 'Unknown date')

  // Detect multi-file JSON and show first file's code
  const _raw = project.code || ''
  const _isMulti = _raw.startsWith('{"__kf1__"')
  const codePreview = (() => {
    if (_isMulti) {
      try {
        const files = JSON.parse(_raw).__kf1__
        return files.map(f => `/* ${f.name} */\n${f.code}`).join('\n\n').slice(0, 300).trim()
      } catch {}
    }
    return _raw.slice(0, 200).trim() || '// No code yet'
  })()

  return (
    <article
      className="card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform var(--t-normal), box-shadow var(--t-normal), border-color var(--t-normal)',
        transform: hovered ? 'translateY(-3px)' : 'none',
        boxShadow: hovered ? 'var(--shadow-glow)' : 'var(--shadow-md)',
        borderColor: hovered ? 'var(--clr-border-glow)' : 'var(--clr-border)',
        cursor: 'pointer',
      }}
    >
      {/* Color bar */}
      <div style={{ height: 3, background: meta.color, flexShrink: 0 }} />

      <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', flex: 1, gap: 12 }}>
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 'var(--r-sm)',
                background: `${meta.color}22`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <LangIcon lang={project.language} size={18} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3
                style={{
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  marginBottom: 2,
                }}
              >
                {project.title_ar || project.title_en || project.title || t('بدون عنوان', 'Untitled')}
              </h3>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: meta.color,
                  fontWeight: 600,
                  background: `${meta.color}18`,
                  padding: '1px 8px',
                  borderRadius: 'var(--r-full)',
                  border: `1px solid ${meta.color}40`,
                }}
              >
                {meta.label}
              </span>
            </div>
          </div>
          {/* Delete button */}
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(project) }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--clr-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              padding: 4,
              borderRadius: 'var(--r-sm)',
              transition: 'color var(--t-fast)',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--clr-red)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--clr-text-muted)' }}
            title={t('حذف المشروع', 'Delete project')}
          >
            <Fi n="trash" size={14} />
          </button>
        </div>

        {/* Code preview */}
        <div
          style={{
            background: '#0a0c14',
            borderRadius: 'var(--r-sm)',
            padding: '10px 12px',
            fontFamily: 'var(--font-code)',
            fontSize: '0.72rem',
            lineHeight: 1.65,
            direction: 'ltr',
            textAlign: 'left',
            maxHeight: 90,
            overflow: 'hidden',
            border: '1px solid var(--clr-border)',
            color: '#a9b1d6',
            flex: 1,
            position: 'relative',
          }}
        >
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{codePreview}</pre>
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              insetInline: 0,
              height: 28,
              background: 'linear-gradient(transparent, #0a0c14)',
            }}
          />
        </div>

        {/* Meta row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            paddingTop: 10,
            borderTop: '1px solid var(--clr-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: 'var(--clr-text-muted)' }}>
              <Fi n="heart" size={12} color="#FF80B5" />
              {project.likes ?? 0}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: 'var(--clr-text-muted)' }}>
              <Fi n="eye" size={12} />
              {project.views ?? 0}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: 'var(--clr-text-muted)' }}>
              <Fi n="calendar" size={11} />
              {formattedDate}
            </span>
          </div>

          <button
            className="btn btn-primary btn-sm"
            onClick={(e) => { e.stopPropagation(); onOpen(project) }}
            style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.78rem', padding: '5px 12px' }}
          >
            <Fi n="keyboard" size={12} />
            {t('فتح', 'Open')}
          </button>
        </div>
      </div>
    </article>
  )
}

/* ── Empty state ───────────────────────────────── */
function EmptyState({ t, onNew }) {
  return (
    <div
      style={{
        gridColumn: '1 / -1',
        textAlign: 'center',
        padding: '80px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: 'var(--clr-primary-dim)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 8,
        }}
      >
        <Fi n="folder" size={36} color="var(--clr-primary)" />
      </div>
      <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
        {t('لا توجد مشاريع بعد', 'No projects yet')}
      </h3>
      <p style={{ color: 'var(--clr-text-muted)', maxWidth: 320, lineHeight: 1.8 }}>
        {t(
          'أنشئ مشروعك الأول الآن وابدأ رحلتك البرمجية!',
          'Create your first project now and start your coding journey!'
        )}
      </p>
      <button
        className="btn btn-primary"
        onClick={onNew}
        style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}
      >
        <Fi n="plus" size={14} />
        {t('إنشاء مشروع', 'Create Project')}
      </button>
    </div>
  )
}

/* ── Main Dashboard component ──────────────────── */
export default function Dashboard() {
  const { t } = useLang()
  const toast = useToast()
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()

  const [projects,   setProjects]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [langFilter, setLangFilter] = useState('all')
  const [showNewModal,  setShowNewModal]  = useState(false)
  const [creating,      setCreating]      = useState(false)
  const [deleteTarget,  setDeleteTarget]  = useState(null)
  const [templates,     setTemplates]     = useState([])

  const debounceRef = useRef(null)

  useEffect(() => {
    document.title = t('لوحة المشاريع – كود عربي', 'Projects Dashboard – Arab Code')
    configAPI.templates()
      .then(({ data }) => setTemplates(data.templates || []))
      .catch(() => {})
  }, [t])

  /* Redirect if not logged in */
  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
    }
  }, [isLoggedIn, navigate])

  /* Fetch user projects */
  useEffect(() => {
    if (!isLoggedIn) return
    setLoading(true)
    usersAPI
      .getMeProjects()
      .then((res) => {
        const raw = res.data?.projects || res.data?.data || res.data || []
        setProjects(Array.isArray(raw) ? raw : [])
      })
      .catch(() => {
        toast(t('تعذّر تحميل المشاريع', 'Failed to load projects'), 'error')
        setProjects([])
      })
      .finally(() => setLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn])

  /* Filtered + searched list */
  const filtered = projects.filter((p) => {
    const matchLang = langFilter === 'all' || p.language === langFilter
    const q = search.trim().toLowerCase()
    const matchSearch = !q || (p.title_ar || p.title_en || p.title || '').toLowerCase().includes(q) || (p.language || '').toLowerCase().includes(q)
    return matchLang && matchSearch
  })

  /* Create project */
  const handleCreate = async ({ title, template }) => {
    setCreating(true)
    try {
      const payload = {
        titleAr: title,
        titleEn: title,
        language: template.lang,
        code: template.code,
        descriptionAr: template.descAr,
        descriptionEn: template.descEn,
      }
      const res = await projectsAPI.create(payload)
      const created = res.data?.project || res.data
      setProjects((prev) => [created, ...prev])
      setShowNewModal(false)
      toast(t('تم إنشاء المشروع بنجاح!', 'Project created successfully!'), 'success')
      // Immediately open editor
      sessionStorage.setItem('editorProject', JSON.stringify(created))
      navigate('/editor')
    } catch (err) {
      toast(err?.response?.data?.message || t('فشل إنشاء المشروع', 'Failed to create project'), 'error')
    } finally {
      setCreating(false)
    }
  }

  /* Open project in editor */
  const handleOpen = (project) => {
    sessionStorage.setItem('editorProject', JSON.stringify(project))
    navigate('/editor')
  }

  /* Delete project */
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    const id = deleteTarget.id
    setDeleteTarget(null)
    try {
      await projectsAPI.remove(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
      toast(t('تم حذف المشروع', 'Project deleted'), 'success')
    } catch {
      toast(t('فشل حذف المشروع', 'Failed to delete project'), 'error')
    }
  }

  /* Debounced search tracking (already reactive via filter, just for UX intent) */
  const handleSearchChange = (val) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setSearch(val), 0)
    setSearch(val)
  }

  return (
    <main style={{ paddingTop: 'var(--nav-height)', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      {/* Hero / header */}
      <div
        style={{
          background: 'var(--clr-surface)',
          borderBottom: '1px solid var(--clr-border)',
          paddingTop: 40,
          paddingBottom: 40,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          className="orb"
          style={{
            width: 320,
            height: 320,
            top: -120,
            insetInlineEnd: -60,
            background: 'var(--clr-primary)',
            opacity: 0.1,
            position: 'absolute',
            borderRadius: '50%',
            filter: 'blur(60px)',
            pointerEvents: 'none',
          }}
        />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)',
                  fontWeight: 800,
                  marginBottom: 6,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <Fi n="folder" solid size={26} color="var(--clr-primary)" />
                {t('مشاريعي', 'My Projects')}
              </h1>
              <p style={{ color: 'var(--clr-text-secondary)', fontSize: '0.95rem' }}>
                {t('إدارة وتطوير مشاريعك البرمجية', 'Manage and develop your coding projects')}
              </p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowNewModal(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.95rem' }}
            >
              <Fi n="plus-circle" size={16} />
              {t('مشروع جديد', 'New Project')}
            </button>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div
        className="container"
        style={{ paddingTop: 28, paddingBottom: 12 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
            <input
              className="input"
              placeholder={t('ابحث في المشاريع...', 'Search projects...')}
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              style={{ paddingInlineStart: 38, borderRadius: 'var(--r-full)' }}
            />
            <span
              style={{
                position: 'absolute',
                top: '50%',
                insetInlineStart: 12,
                transform: 'translateY(-50%)',
                color: 'var(--clr-text-muted)',
                display: 'flex',
                pointerEvents: 'none',
              }}
            >
              <Fi n="search" size={13} />
            </span>
          </div>

          {/* Language filter tabs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {FILTER_TABS.map((f) => {
              const active = langFilter === f.id
              return (
                <button
                  key={f.id}
                  onClick={() => setLangFilter(f.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 14px',
                    background: active ? 'var(--clr-primary-dim)' : 'var(--clr-card)',
                    border: `1px solid ${active ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                    borderRadius: 'var(--r-full)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: active ? 'var(--clr-primary)' : 'var(--clr-text-secondary)',
                    cursor: 'pointer',
                    transition: 'all var(--t-normal)',
                    fontFamily: 'inherit',
                  }}
                >
                  {f.brand ? (
                    <FiBrand n={f.brand} size={11} color={active ? f.color : undefined} />
                  ) : (
                    <Fi n={f.fi} size={11} color={active ? f.color : undefined} />
                  )}
                  {t(f.labelAr, f.labelEn)}
                </button>
              )
            })}
          </div>

          {/* Count badge */}
          <span
            style={{
              marginInlineStart: 'auto',
              fontSize: '0.82rem',
              color: 'var(--clr-text-muted)',
              whiteSpace: 'nowrap',
            }}
          >
            {loading
              ? t('جارٍ التحميل...', 'Loading...')
              : t(
                  `${filtered.length} مشروع`,
                  `${filtered.length} project${filtered.length !== 1 ? 's' : ''}`
                )}
          </span>
        </div>
      </div>

      {/* Projects grid */}
      <div className="container" style={{ paddingTop: 16, paddingBottom: 80 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 20,
          }}
        >
          {/* Loading skeletons */}
          {loading &&
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}

          {/* Empty state */}
          {!loading && filtered.length === 0 && (
            <EmptyState t={t} onNew={() => setShowNewModal(true)} />
          )}

          {/* Project cards */}
          {!loading &&
            filtered.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                t={t}
                onDelete={setDeleteTarget}
                onOpen={handleOpen}
              />
            ))}
        </div>
      </div>

      {/* New project modal */}
      {showNewModal && (
        <NewProjectModal
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreate}
          t={t}
          loading={creating}
          templates={templates}
        />
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <DeleteModal
          project={deleteTarget}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
          t={t}
        />
      )}
    </main>
  )
}
