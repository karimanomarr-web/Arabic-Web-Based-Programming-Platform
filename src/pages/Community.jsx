import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { projectsAPI, usersAPI, questionsAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)

const LANG_META = {
  python:     { brand:'python',     color:'#3B82F6', label:'Python' },
  javascript: { brand:'javascript', color:'#F59E0B', label:'JavaScript' },
  web:        { brand:'html5',      color:'#F97316', label:'HTML/CSS' },
  cpp:        { fi:'code',          color:'#8B5CF6', label:'C++' },
  beginner:   { fi:'seedling',      color:'#80FFB5', label:'مبتدئ' },
}


const FILTER_TABS = [
  { id:'all',        fi:'grid',       color:'var(--clr-primary)', ar:'الكل',      en:'All' },
  { id:'python',     brand:'python',  color:'#3B82F6',             ar:'Python',    en:'Python' },
  { id:'javascript', brand:'javascript', color:'#F59E0B',          ar:'JavaScript',en:'JavaScript' },
  { id:'web',        brand:'html5',   color:'#F97316',             ar:'ويب',       en:'Web' },
  { id:'cpp',        fi:'code',       color:'#8B5CF6',             ar:'C++',       en:'C++' },
  { id:'beginner',   fi:'seedling',   color:'#80FFB5',             ar:'مبتدئ',     en:'Beginner' },
]

function LangIcon({ lang, size = 12 }) {
  const m = LANG_META[lang]
  if (!m) return null
  return m.brand
    ? <FiBrand n={m.brand} size={size} color={m.color}/>
    : <Fi n={m.fi} size={size} color={m.color}/>
}

/** Map an API project object to the shape ProjectCard expects */
function mapProject(raw) {
  const lang = raw.language || 'python'
  const meta = LANG_META[lang]

  // Derive a difficulty badge from language / tags
  const tags = Array.isArray(raw.tags) ? raw.tags : []
  let diff    = 'easy'
  let diffAr  = 'مبتدئ'
  let diffEn  = 'Beginner'
  if (tags.includes('advanced') || tags.includes('hard')) {
    diff = 'hard'; diffAr = 'متقدم'; diffEn = 'Advanced'
  } else if (tags.includes('medium') || tags.includes('intermediate')) {
    diff = 'medium'; diffAr = 'متوسط'; diffEn = 'Medium'
  }

  // Avatar: first letter of display_name or username
  const displayName = raw.display_name || raw.username || '؟'
  const avatar      = displayName.charAt(0)

  // Pick a gradient based on lang colour
  const gradColor = meta?.color || '#D4AF37'
  const grad      = `135deg,${gradColor},#0C0A08`

  // Relative time (simple)
  const timeEn = raw.created_at
    ? new Date(raw.created_at).toLocaleDateString('en-GB', { day:'numeric', month:'short' })
    : ''
  const timeAr = timeEn

  return {
    id:        raw.id,
    user:      raw.display_name || raw.username || '',
    userEn:    raw.display_name || raw.username || '',
    handle:    raw.username ? `@${raw.username}` : '',
    avatar,
    grad,
    time:      timeAr,
    timeEn,
    lang,
    diff,
    diffAr,
    diffEn,
    likes:     raw.likes   ?? 0,
    comments:  0,           // not yet in API
    forks:     raw.forks   ?? 0,
    tags,
    tagLabels: tags.length ? tags : [meta?.label || lang],
    titleAr:   raw.title_ar   || raw.title_en || '',
    titleEn:   raw.title_en   || raw.title_ar || '',
    descAr:    raw.description_ar || raw.description_en || '',
    descEn:    raw.description_en || raw.description_ar || '',
    code:      raw.code || '',
  }
}

/** Map an API leaderboard user to the shape the sidebar expects */
function mapLeaderEntry(raw, index) {
  const rank      = index + 1
  const name      = raw.display_name || raw.username || '؟'
  const avatar    = name.charAt(0)
  const GRADS     = [
    '135deg,#D4AF37,#9A7C1E',
    '135deg,#C9857D,#D4AF37',
    '135deg,#A897C8,#D4AF37',
    '135deg,#82BF8A,#F0DFA0',
    '135deg,#D4AF37,#C9857D',
  ]
  const cls       = rank <= 3 ? `rank-${rank}` : 'rank-n'
  const score     = raw.score ?? raw.points ?? raw.total_score ?? 0
  const username  = raw.username || null
  return { rank, avatar, grad: GRADS[index % GRADS.length], nameAr: name, nameEn: name, score: String(score), cls, username }
}

function ProjectCard({ p, t }) {
  const [liked, setLiked]           = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const [count, setCount]           = useState(p.likes)
  const toast = useToast()

  const handleLike = () => {
    const next = !liked; setLiked(next); setCount(c => next ? c+1 : c-1)
    if (next) toast(t('أُضيف إلى المفضلة!','Added to favorites!'), 'success', 1500)
    projectsAPI.toggleLike(p.id).catch(() => {
      // revert on error
      setLiked(l => !l); setCount(c => next ? c-1 : c+1)
    })
  }
  const handleBookmark = () => {
    const next = !bookmarked; setBookmarked(next)
    toast(next ? t('تم الحفظ!','Bookmarked!') : t('تم الإزالة','Removed'), next ? 'success' : 'info', 1500)
  }
  const handleShare = () => {
    navigator.clipboard.writeText(`https://kodarabi.com/p/${p.id}`)
    toast(t('تم نسخ الرابط!','Link copied!'), 'success', 1500)
  }

  return (
    <article className="card project-card">
      <div style={{ display:'flex', alignItems:'flex-start', gap:12, marginBottom:16 }}>
        <div className="avatar-placeholder" style={{ width:44, height:44, fontSize:'0.9rem', background:`linear-gradient(${p.grad})`, flexShrink:0 }}>{p.avatar}</div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:700, fontSize:'0.95rem' }}>{t(p.user, p.userEn)}</div>
          <div style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>{p.handle} · {t(p.time, p.timeEn)}</div>
        </div>
        <span className={`badge badge-${p.diff === 'easy' ? 'primary' : p.diff === 'medium' ? 'purple' : 'pink'}`} style={{display:'flex',alignItems:'center',gap:4}}>
          <LangIcon lang={p.lang} size={10}/>
          {LANG_META[p.lang]?.label}
        </span>
      </div>

      <div style={{ background:'#0a0c14', borderRadius:'var(--r-sm)', padding:14, fontFamily:'var(--font-code)', fontSize:'0.78rem', lineHeight:1.7, direction:'ltr', textAlign:'left', marginBottom:14, maxHeight:100, overflow:'hidden', border:'1px solid var(--clr-border)' }}
        dangerouslySetInnerHTML={{ __html: p.code }} />

      <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:8 }}>{t(p.titleAr, p.titleEn)}</h3>
      <p style={{ fontSize:'0.88rem', color:'var(--clr-text-secondary)', lineHeight:1.7, marginBottom:12 }}>{t(p.descAr, p.descEn)}</p>

      <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:12 }}>
        {p.tagLabels.map(tag => <span key={tag} className="tag">{tag}</span>)}
        <span className={`badge badge-${p.diff}`}>{t(p.diffAr, p.diffEn)}</span>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:8, paddingTop:14, borderTop:'1px solid var(--clr-border)', flexWrap:'wrap' }}>
        <button className={`action-btn like-btn${liked?' liked':''}`} onClick={handleLike} style={{display:'flex',alignItems:'center',gap:5}}>
          <Fi n="heart" solid={liked} size={12} color={liked?'#FF80B5':undefined}/> {count}
        </button>
        <button className="action-btn" style={{display:'flex',alignItems:'center',gap:5}}>
          <Fi n="comment" size={12}/> {p.comments}
        </button>
        <button className={`action-btn${bookmarked?' liked':''}`} onClick={handleBookmark}
          style={bookmarked ? {color:'var(--clr-accent)',borderColor:'var(--clr-accent)',display:'flex',alignItems:'center',gap:5} : {display:'flex',alignItems:'center',gap:5}}>
          <Fi n={bookmarked?'bookmark':'bookmark'} solid={bookmarked} size={12}/>
        </button>
        <button className="action-btn" onClick={handleShare} style={{display:'flex',alignItems:'center',gap:5}}>
          <Fi n="link" size={12}/>
        </button>
        <Link to="/editor" className="action-btn open-btn" style={{display:'flex',alignItems:'center',gap:5}}>
          <Fi n="keyboard" size={12}/> {t('فتح','Open')}
        </Link>
      </div>
    </article>
  )
}

export default function Community() {
  const { t } = useLang()
  const toast = useToast()
  const { isLoggedIn } = useAuth()
  const [activeFilter, setActiveFilter] = useState('all')
  const [search, setSearch]             = useState('')
  const [question, setQuestion]         = useState('')
  const [postingQ, setPostingQ]         = useState(false)

  // Projects state
  const [projects, setProjects]         = useState([])
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [projectsError, setProjectsError]     = useState(null)
  const [page, setPage]                 = useState(1)
  const [hasMore, setHasMore]           = useState(true)
  const [sort, setSort]                 = useState('newest')

  // Leaderboard state
  const [leaderboard, setLeaderboard]   = useState([])

  // Trending tags state
  const [trendingTags, setTrendingTags] = useState([])

  // Questions state
  const [questions, setQuestions]       = useState([])

  // Debounce ref for search
  const debounceRef = useRef(null)

  useEffect(() => { document.title = t('المجتمع – كود عربي','Community – Arab Code') }, [t])

  // Load leaderboard, trending tags, and questions on mount
  useEffect(() => {
    usersAPI.leaderboard({ limit: 5 })
      .then(res => {
        const data = res.data?.users || res.data?.leaderboard || res.data || []
        if (Array.isArray(data) && data.length > 0) {
          setLeaderboard(data.map(mapLeaderEntry))
        }
      })
      .catch(() => {})

    projectsAPI.trendingTags({ limit: 10 })
      .then(res => {
        const tags = res.data?.tags || []
        if (Array.isArray(tags) && tags.length > 0) setTrendingTags(tags)
      })
      .catch(() => {})

    questionsAPI.list({ limit: 3 })
      .then(res => {
        const qs = res.data?.questions || []
        if (Array.isArray(qs)) setQuestions(qs)
      })
      .catch(() => {})
  }, [])

  // Reload projects when filter/search/sort changes
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const doFetch = (currentPage) => {
      setLoadingProjects(true)
      setProjectsError(null)

      const params = { limit: 12, page: currentPage, sort }
      if (activeFilter !== 'all') params.language = activeFilter
      if (search.trim())          params.search   = search.trim()

      projectsAPI.list(params)
        .then(res => {
          const raw  = res.data?.projects || res.data?.data || res.data || []
          const list = Array.isArray(raw) ? raw.map(mapProject) : []
          setProjects(prev => currentPage === 1 ? list : [...prev, ...list])
          setHasMore(list.length === 12)
        })
        .catch(err => {
          setProjectsError(err?.response?.data?.message || err.message || t('حدث خطأ','An error occurred'))
        })
        .finally(() => setLoadingProjects(false))
    }

    // Reset to page 1 on filter/search/sort change
    setPage(1)
    setProjects([])

    if (search.trim()) {
      debounceRef.current = setTimeout(() => doFetch(1), 400)
    } else {
      doFetch(1)
    }

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter, search, sort])

  // Load more pages
  useEffect(() => {
    if (page === 1) return  // already handled by the filter/search effect

    setLoadingProjects(true)
    setProjectsError(null)

    const params = { limit: 12, page, sort }
    if (activeFilter !== 'all') params.language = activeFilter
    if (search.trim())          params.search   = search.trim()

    projectsAPI.list(params)
      .then(res => {
        const raw  = res.data?.projects || res.data?.data || res.data || []
        const list = Array.isArray(raw) ? raw.map(mapProject) : []
        setProjects(prev => [...prev, ...list])
        setHasMore(list.length === 12)
      })
      .catch(err => {
        setProjectsError(err?.response?.data?.message || err.message || t('حدث خطأ','An error occurred'))
      })
      .finally(() => setLoadingProjects(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  const handleLoadMore = () => {
    if (!loadingProjects && hasMore) setPage(p => p + 1)
  }

  return (
    <main>
      {/* Hero */}
      <div className="community-hero" style={{ paddingTop:'calc(var(--nav-height) + 40px)', paddingBottom:40 }}>
        <div className="orb" style={{ width:400, height:400, top:-150, insetInlineEnd:-100, background:'var(--clr-primary)', opacity:0.12 }} />
        <div className="container" style={{ position:'relative', zIndex:1 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:24, flexWrap:'wrap' }}>
            <div>
              <h1 style={{ fontSize:'clamp(1.8rem,4vw,2.8rem)', fontWeight:800, marginBottom:8, display:'flex', alignItems:'center', gap:12 }}>
                <Fi n="users" size={28} color="var(--clr-primary)"/>
                {t('مجتمع ','Arab ')}
                <span className="text-gradient">{t('المبرمجين العرب','Developers')}</span>
                {t('', ' Community')}
              </h1>
              <p style={{ color:'var(--clr-text-secondary)', fontSize:'1rem' }}>
                {t('اكتشف مشاريع رائعة وتواصل مع مطورين عرب من حول العالم.','Discover amazing projects and connect with Arab developers worldwide.')}
              </p>
            </div>
            <div style={{ position:'relative', flex:1, maxWidth:420 }}>
              <input className="input" style={{ paddingInlineEnd:44, background:'var(--clr-card)', borderRadius:'var(--r-full)' }}
                placeholder={t('ابحث عن مشاريع، مطورين...','Search projects, developers...')}
                value={search} onChange={e => setSearch(e.target.value)} />
              <span style={{ position:'absolute', top:'50%', insetInlineEnd:14, transform:'translateY(-50%)', color:'var(--clr-text-muted)', display:'flex' }}>
                <Fi n="search" size={14}/>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop:40, paddingBottom:96 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:40, alignItems:'start' }}>

          {/* Feed */}
          <div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12, marginBottom:28 }}>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                {FILTER_TABS.map(f => (
                  <button key={f.id} onClick={() => setActiveFilter(f.id)}
                    style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 16px', background: activeFilter===f.id ? 'var(--clr-primary-dim)' : 'var(--clr-card)', border:`1px solid ${activeFilter===f.id ? 'var(--clr-primary)' : 'var(--clr-border)'}`, borderRadius:'var(--r-full)', fontSize:'0.83rem', fontWeight:600, color: activeFilter===f.id ? 'var(--clr-primary)' : 'var(--clr-text-secondary)', cursor:'pointer', transition:'all var(--t-normal)', fontFamily:'inherit' }}>
                    {f.brand ? <FiBrand n={f.brand} size={12} color={activeFilter===f.id?f.color:undefined}/> : <Fi n={f.fi} size={12} color={activeFilter===f.id?f.color:undefined}/>}
                    {t(f.ar, f.en)}
                  </button>
                ))}
              </div>
              <select className="input" style={{ width:'auto', padding:'8px 16px', borderRadius:'var(--r-full)', fontSize:'0.85rem' }}
                value={sort} onChange={e => setSort(e.target.value)}>
                <option value="newest">{t('الأحدث','Newest')}</option>
                <option value="popular">{t('الأكثر إعجاباً','Most Liked')}</option>
                <option value="most_viewed">{t('الأكثر مشاهدة','Most Viewed')}</option>
              </select>
            </div>

            {/* Loading skeleton */}
            {loadingProjects && projects.length === 0 && (
              <div style={{ textAlign:'center', padding:80, color:'var(--clr-text-muted)' }}>
                <Fi n="spinner" size={32} style={{ margin:'0 auto 16px', display:'block', opacity:0.4 }}/>
                <p>{t('جارٍ التحميل...','Loading...')}</p>
              </div>
            )}

            {/* Error state */}
            {projectsError && projects.length === 0 && (
              <div style={{ textAlign:'center', padding:80, color:'var(--clr-text-muted)' }}>
                <Fi n="exclamation-circle" size={40} style={{ margin:'0 auto 16px', display:'block', opacity:0.4 }}/>
                <p style={{ marginBottom:16 }}>{projectsError}</p>
                <button className="btn btn-outline" onClick={() => { setPage(1); setProjects([]) }}>
                  {t('إعادة المحاولة','Retry')}
                </button>
              </div>
            )}

            {/* Empty state */}
            {!loadingProjects && !projectsError && projects.length === 0 && (
              <div style={{ textAlign:'center', padding:80, color:'var(--clr-text-muted)' }}>
                <Fi n="search" size={40} style={{ margin:'0 auto 16px', display:'block', opacity:0.3 }}/>
                <p>{t('لا توجد نتائج','No results found')}</p>
              </div>
            )}

            {projects.map(p => <ProjectCard key={p.id} p={p} t={t}/>)}

            {/* Inline loading indicator for subsequent pages */}
            {loadingProjects && projects.length > 0 && (
              <div style={{ textAlign:'center', padding:24, color:'var(--clr-text-muted)', fontSize:'0.88rem' }}>
                {t('جارٍ التحميل...','Loading...')}
              </div>
            )}

            {!loadingProjects && hasMore && (
              <button className="btn btn-outline" style={{ width:'100%', marginTop:8 }} onClick={handleLoadMore}>
                {t('تحميل المزيد','Load More')}
              </button>
            )}

            {!loadingProjects && !hasMore && projects.length > 0 && (
              <p style={{ textAlign:'center', marginTop:16, color:'var(--clr-text-muted)', fontSize:'0.85rem' }}>
                {t('لا توجد مشاريع أخرى','No more projects')}
              </p>
            )}
          </div>

          {/* Sidebar */}
          <aside style={{ position:'sticky', top:'calc(var(--nav-height) + 24px)', display:'flex', flexDirection:'column', gap:20 }}>

            <div className="card" style={{ padding:20 }}>
              <h3 style={{ marginBottom:20, fontSize:'1rem', display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="trophy" solid size={15} color="#F59E0B"/>
                {t('المتصدرون هذا الأسبوع','Top This Week')}
              </h3>
              {leaderboard.length === 0 && (
                <p style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)', textAlign:'center', padding:'12px 0' }}>
                  {t('لا يوجد متصدرون بعد','No leaders yet')}
                </p>
              )}
              {leaderboard.map(l => (
                <Link key={l.rank}
                  to={l.username ? `/profile/${l.username}` : '#'}
                  className="leaderboard-item"
                  style={{ textDecoration:'none', color:'inherit', cursor: l.username ? 'pointer' : 'default' }}>
                  <div className={`rank-badge ${l.cls}`}>{l.rank}</div>
                  <div className="avatar-placeholder" style={{ width:30, height:30, fontSize:'0.75rem', background:`linear-gradient(${l.grad})` }}>{l.avatar}</div>
                  <div style={{ flex:1, fontSize:'0.88rem', fontWeight:600 }}>{t(l.nameAr, l.nameEn)}</div>
                  <div style={{ fontSize:'0.78rem', color:'var(--clr-primary)', fontFamily:'var(--font-code)', fontWeight:700 }}>{l.score}</div>
                </Link>
              ))}
              <button className="btn btn-ghost btn-sm" style={{ width:'100%', marginTop:12, justifyContent:'center' }}
                onClick={() => {
                  usersAPI.leaderboard({ limit: 20 })
                    .then(res => {
                      const data = res.data?.leaderboard || res.data?.users || res.data || []
                      if (Array.isArray(data)) setLeaderboard(data.map(mapLeaderEntry))
                    })
                    .catch(() => {})
                }}>
                {t('عرض الكل','View All')}
              </button>
            </div>

            <div className="card" style={{ padding:20 }}>
              <h4 style={{ marginBottom:14, fontSize:'0.95rem', display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="fire" solid size={14} color="#F59E0B"/>
                {t('الوسوم الرائجة','Trending Tags')}
              </h4>
              <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                {trendingTags.length === 0 && (
                  <span style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>{t('لا توجد وسوم بعد','No tags yet')}</span>
                )}
                {trendingTags.map(tag => (
                  <span key={tag} className="tag" onClick={() => setSearch(tag)} style={{cursor:'pointer'}}>#{tag}</span>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding:20 }}>
              <h4 style={{ marginBottom:14, fontSize:'0.95rem', display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="comment-alt" size={14} color="var(--clr-primary)"/>
                {t('اسأل المجتمع','Ask Community')}
              </h4>
              <form onSubmit={async e => {
                e.preventDefault()
                if (!question.trim()) return
                if (!isLoggedIn) { toast(t('سجّل دخولك أولاً','Please log in first'), 'error', 2000); return }
                setPostingQ(true)
                try {
                  const res = await questionsAPI.create({ body: question.trim() })
                  const newQ = res.data?.question
                  if (newQ) setQuestions(prev => [newQ, ...prev.slice(0, 2)])
                  toast(t('تم نشر سؤالك!','Question posted!'), 'success')
                  setQuestion('')
                } catch {
                  toast(t('حدث خطأ، حاول مجدداً','An error occurred, try again'), 'error', 2000)
                } finally { setPostingQ(false) }
              }}>
                <input className="input" placeholder={t('ما سؤالك؟...','Your question?...')} value={question} onChange={e => setQuestion(e.target.value)} style={{ marginBottom:10 }} />
                <button type="submit" disabled={postingQ} className="btn btn-primary btn-sm" style={{ width:'100%', justifyContent:'center', display:'flex', alignItems:'center', gap:6 }}>
                  <Fi n="paper-plane" size={12} color="#fff"/>
                  {postingQ ? t('جارٍ النشر...','Posting...') : t('نشر السؤال','Post Question')}
                </button>
              </form>
              <div style={{ marginTop:16, display:'flex', flexDirection:'column', gap:10 }}>
                {questions.length === 0 && (
                  <p style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)', textAlign:'center' }}>
                    {t('لا توجد أسئلة بعد','No questions yet')}
                  </p>
                )}
                {questions.map(qa => (
                  <div key={qa.id} style={{ padding:12, background:'var(--clr-surface)', borderRadius:'var(--r-sm)', border:'1px solid var(--clr-border)', cursor:'pointer', transition:'border-color var(--t-normal)' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor='var(--clr-border-glow)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor='var(--clr-border)'}>
                    <div style={{ fontWeight:600, fontSize:'0.85rem', marginBottom:6, display:'flex', alignItems:'flex-start', gap:6 }}>
                      <Fi n="question-circle" size={13} color="var(--clr-primary)" style={{flexShrink:0, marginTop:2}}/> {qa.body}
                    </div>
                    <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>
                      {t(`${qa.answers} إجابة`, `${qa.answers} answers`)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
