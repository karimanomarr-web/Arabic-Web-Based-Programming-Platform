import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { usersAPI, projectsAPI } from '../services/api'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)

// Map language string to icon
function langIcon(language) {
  if (!language) return { fi:'code', color:'#C2A0FD' }
  const l = language.toLowerCase()
  if (l.includes('python'))     return { brand:'python',     color:'#3B82F6' }
  if (l.includes('javascript')) return { brand:'javascript', color:'#F59E0B' }
  if (l.includes('typescript')) return { brand:'typescript', color:'#2563EB' }
  if (l.includes('html'))       return { brand:'html5',      color:'#F97316' }
  if (l.includes('css'))        return { brand:'css3',       color:'#2563EB' }
  if (l.includes('java'))       return { brand:'java',       color:'#F97316' }
  if (l.includes('c++') || l.includes('cpp')) return { fi:'code', color:'#8B5CF6' }
  return { fi:'code', color:'#C2A0FD' }
}

// Map lang key to display name
function langLabel(lang) {
  const m = {
    python:'Python', javascript:'JavaScript', html:'HTML/CSS', web:'HTML/CSS',
    cpp:'C++', java:'Java', typescript:'TypeScript', rust:'Rust',
  }
  return m[lang?.toLowerCase()] || lang || 'Other'
}

// Calculate badges from real user data
function computeBadges(profile, stats, projects) {
  const solved      = parseInt(stats?.solved       || profile?.solved_count  || 0)
  const streak      = parseInt(profile?.streak     || 0)
  const level       = parseInt(profile?.level      || 1)
  const hardSolved  = parseInt(stats?.byDifficulty?.hard || 0)
  const projCount   = parseInt(profile?.projects_count || projects?.length || 0)
  const totalLikes  = (projects || []).reduce((s, p) => s + (p.likes || 0), 0)
  const followers   = parseInt(profile?.followers_count || 0)
  const successRate = parseInt(stats?.total_submissions) > 0
    ? (solved / parseInt(stats.total_submissions)) * 100 : 0

  return [
    { fi:'rocket',   nameAr:'المبادر',          nameEn:'Pioneer',          descAr:'أول مشروع منشور',    descEn:'First published project',  earned: projCount >= 1,      cls:'badge-primary', prog: projCount < 1    ? { a:projCount,  b:1 }    : null, color:'#C2A0FD' },
    { fi:'fire',     nameAr:'أسبوع مستمر',      nameEn:'Week Streak',      descAr:'٧ أيام متتالية',      descEn:'7 consecutive days',       earned: streak >= 7,         cls:'badge-accent',  prog: streak < 7       ? { a:streak,     b:7 }    : null, color:'#F59E0B' },
    { fi:'trophy',   nameAr:'صيّاد التحديات',   nameEn:'Challenge Hunter', descAr:'حلّ ٥٠ تحدياً',       descEn:'Solved 50 challenges',     earned: solved >= 50,        cls:'badge-primary', prog: solved < 50      ? { a:solved,     b:50 }   : null, color:'#C2A0FD' },
    { fi:'star',     nameAr:'النجم الصاعد',     nameEn:'Rising Star',      descAr:'١٠٠٠+ إعجاب',         descEn:'1000+ project likes',      earned: totalLikes >= 1000,  cls:'badge-green',   prog: totalLikes < 1000? { a:totalLikes, b:1000 } : null, color:'#80FFB5' },
    { fi:'brain',    nameAr:'خبير الخوارزميات', nameEn:'Algorithm Expert', descAr:'حلّ ٢٠ تحدياً صعباً', descEn:'Solve 20 hard challenges', earned: hardSolved >= 20,    cls:'badge-primary', prog: { a:hardSolved,  b:20 },   color:'var(--clr-accent)' },
    { fi:'diamond',  nameAr:'الألماسي',          nameEn:'Diamond',          descAr:'المستوى ٢٥+',         descEn:'Reach level 25+',          earned: level >= 25,         cls:'badge-primary', prog: level < 25       ? { a:level,      b:25 }   : null, color:'var(--clr-accent)' },
    { fi:'globe',    nameAr:'المؤثر العربي',    nameEn:'Arab Influencer',  descAr:'١٠٠٠+ متابع',         descEn:'1000+ followers',          earned: followers >= 1000,   cls:'badge-primary', prog: { a:followers,   b:1000 }, color:'var(--clr-accent)' },
    { fi:'bullseye', nameAr:'المثالي',           nameEn:'Perfectionist',    descAr:'نسبة نجاح ٩٥٪+',       descEn:'95%+ success rate',        earned: successRate >= 95,   cls:'badge-primary', prog: { a:Math.round(successRate), b:95 }, color:'var(--clr-accent)' },
  ]
}

// Build skills list from project language distribution
function computeSkills(projects) {
  if (!projects?.length) return []
  const counts = {}
  projects.forEach(p => { const l = (p.language || 'other').toLowerCase(); counts[l] = (counts[l] || 0) + 1 })
  const maxCount = Math.max(...Object.values(counts), 1)
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([lang, count]) => {
      const icon = langIcon(lang)
      return { name: langLabel(lang), ...icon, pct: Math.max(10, Math.round((count / maxCount) * 100)) }
    })
}

// Heatmap using real activity data
function Heatmap({ activity = [] }) {
  const actMap = useMemo(() => {
    const m = {}
    activity.forEach(a => { m[a.date?.slice(0, 10)] = parseInt(a.count) })
    return m
  }, [activity])

  const cells = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 52 * 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - (52 * 7 - 1 - i))
      const key   = d.toISOString().slice(0, 10)
      const count = actMap[key] || 0
      if (count >= 5) return 'l5'
      if (count >= 4) return 'l4'
      if (count >= 3) return 'l3'
      if (count >= 2) return 'l2'
      if (count >= 1) return 'l1'
      return ''
    })
  }, [actMap])

  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(52, 1fr)', gap:3, overflowX:'auto', paddingBottom:8 }}>
      {cells.map((cls, i) => <div key={i} className={`heatmap-cell${cls ? ' ' + cls : ''}`} />)}
    </div>
  )
}

// Format relative time
function relTime(dateStr, t) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 3600)   return t(`منذ ${Math.floor(diff/60)} دقيقة`,  `${Math.floor(diff/60)} min ago`)
  if (diff < 86400)  return t(`منذ ${Math.floor(diff/3600)} ساعة`, `${Math.floor(diff/3600)} hr ago`)
  if (diff < 604800) return t(`منذ ${Math.floor(diff/86400)} يوم`,  `${Math.floor(diff/86400)} day${diff<172800?'':'s'} ago`)
  return new Date(dateStr).toLocaleDateString('ar-EG', { day:'numeric', month:'short' })
}

const GRADS = [
  '135deg,#D4AF37,#9A7C1E', '135deg,#C9857D,#D4AF37',
  '135deg,#A897C8,#D4AF37', '135deg,#82BF8A,#F0DFA0',
  '135deg,#D4AF37,#C9857D', '135deg,#F0DFA0,#A897C8',
]

function FollowRow({ u, t, onFollow }) {
  const [fol, setFol] = useState(u.is_following || false)
  const toast = useToast()

  const handleFollow = async () => {
    const next = !fol
    setFol(next)
    try {
      await usersAPI.follow(u.username)
      if (onFollow) onFollow(u.username, next)
    } catch {
      setFol(!next)
      toast(t('حدث خطأ','Error occurred'), 'error')
    }
  }

  const avatar = (u.display_name || u.username || '؟').charAt(0)
  const grad   = GRADS[u.username?.charCodeAt(0) % GRADS.length] || GRADS[0]

  return (
    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
      <Link to={`/profile/${u.username}`} style={{ textDecoration:'none', display:'flex', alignItems:'center', gap:10, flex:1 }}>
        <div className="avatar-placeholder" style={{ width:36, height:36, fontSize:'0.8rem', background:`linear-gradient(${grad})`, flexShrink:0 }}>{avatar}</div>
        <div>
          <div style={{ fontWeight:600, fontSize:'0.88rem', color:'var(--clr-text)' }}>{u.display_name || u.username}</div>
          <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>@{u.username}</div>
        </div>
      </Link>
      <button className={`btn btn-sm ${fol ? 'btn-primary' : 'btn-ghost'}`} onClick={handleFollow}>
        {fol ? t('تتابع','Following') : t('متابعة','Follow')}
      </button>
    </div>
  )
}

export default function Profile() {
  const { t }    = useLang()
  const toast    = useToast()
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('projects')
  const [following, setFollowing] = useState(false)

  // Core API data
  const [profileData,  setProfileData]  = useState(null)
  const [projects,     setProjects]     = useState([])
  const [statsData,    setStatsData]    = useState(null)
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState(null)

  // Extra API data
  const [followList,   setFollowList]   = useState([])
  const [activityFeed, setActivityFeed] = useState([])

  useEffect(() => {
    document.title = t('ملف المستخدم – كود عربي', 'User Profile – Arab Code')
  }, [t])

  useEffect(() => {
    let cancelled = false
    async function fetchAll() {
      setLoading(true); setError(null)
      try {
        const [meRes, projRes] = await Promise.all([usersAPI.getMe(), usersAPI.getMeProjects()])
        if (cancelled) return
        const me = meRes.data?.user ?? meRes.data
        setProfileData(me)
        setProjects(projRes.data?.projects ?? projRes.data ?? [])

        if (me?.username) {
          try {
            const statsRes = await usersAPI.getStats(me.username)
            if (!cancelled) setStatsData(statsRes.data?.stats ?? statsRes.data)
          } catch {}
        }

        // Fetch following + activity in parallel (non-blocking)
        Promise.all([
          usersAPI.getFollowing().catch(() => ({ data:{ following:[] } })),
          usersAPI.getActivity().catch( () => ({ data:{ activity:[] }  })),
          usersAPI.getSuggested().catch(() => ({ data:{ users:[] }     })),
        ]).then(([folRes, actRes, sugRes]) => {
          if (cancelled) return
          const followed   = folRes.data?.following || []
          const suggested  = sugRes.data?.users     || []
          setFollowList(followed.length ? followed : suggested)
          setActivityFeed(actRes.data?.activity || [])
        })
      } catch (err) {
        if (!cancelled) setError(err?.response?.data?.message || err.message || 'خطأ في تحميل البيانات')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAll()
    return () => { cancelled = true }
  }, [])

  /* ── Derived data ── */
  const displayName   = profileData?.display_name || profileData?.username || user?.username || '...'
  const displayHandle = profileData?.username     || user?.username || ''
  const displayAvatar = displayName?.charAt(0)?.toUpperCase() || '؟'
  const displayBio    = profileData?.bio || ''

  const solved        = parseInt(statsData?.solved       || profileData?.solved_count    || 0)
  const followersCount= parseInt(profileData?.followers_count || 0)

  const STATS = [
    { v: profileData?.streak        ?? 0,           fi:'fire',         labelAr:'أيام متتالية',   labelEn:'Day Streak' },
    { v: followersCount,                             fi:'users',        labelAr:'متابعاً',         labelEn:'Followers' },
    { v: profileData?.points        ?? 0,           fi:'star',         labelAr:'نقاط',             labelEn:'Points' },
    { v: profileData?.projects_count ?? projects.length, fi:'folder',  labelAr:'مشروعاً',          labelEn:'Projects' },
    { v: solved,                                     fi:'check-circle', labelAr:'تحدياً محلولاً',  labelEn:'Challenges Solved' },
  ]

  // Languages Used from real projects
  const langStats = useMemo(() => {
    if (!projects.length) return []
    const counts = {}
    projects.forEach(p => { const l = (p.language || 'other').toLowerCase(); counts[l] = (counts[l] || 0) + 1 })
    const total = Object.values(counts).reduce((s, c) => s + c, 0) || 1
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([lang, count]) => ({
        lang, count,
        pct: Math.round((count / total) * 100),
        name: langLabel(lang),
        ...langIcon(lang),
      }))
  }, [projects])

  // Badges from real data
  const BADGES = useMemo(() => computeBadges(profileData, statsData, projects), [profileData, statsData, projects])

  // Skills from project language distribution
  const SKILLS = useMemo(() => computeSkills(projects), [projects])

  // Active days count from stats activity
  const activeDays = useMemo(() => {
    const act = statsData?.activity
    if (!Array.isArray(act) || !act.length) return 0
    return act.length
  }, [statsData])

  // Map API projects to display shape
  const mappedProjects = projects.map(p => {
    const icon = langIcon(p.language)
    return {
      id:       p.id,
      titleAr:  p.title_ar  || p.title_en || '',
      titleEn:  p.title_en  || p.title_ar || '',
      descAr:   p.description_ar || p.description_en || p.language || '',
      descEn:   p.description_en || p.description_ar || p.language || '',
      badge:    'badge-primary',
      brand:    icon.brand,
      fi:       icon.fi,
      iconColor:icon.color,
      likes:    String(p.likes  ?? 0),
      views:    String(p.views  ?? 0),
      forks:    String(p.forks  ?? 0),
      code:     p.code
        ? p.code.slice(0, 200)
        : `<span class="c-comment"># ${p.title_en || p.title_ar || 'project'}</span>`,
    }
  })

  const tabs = [
    { id:'projects', fi:'folder',          ar:'المشاريع', en:'Projects' },
    { id:'activity', fi:'chart-histogram', ar:'النشاط',   en:'Activity' },
    { id:'badges',   fi:'medal',           ar:'الإنجازات',en:'Badges'   },
    { id:'skills',   fi:'lightbulb',       ar:'المهارات', en:'Skills'   },
  ]

  if (loading) {
    return (
      <main style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ width:48, height:48, border:'3px solid var(--clr-border)', borderTopColor:'var(--clr-primary)', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 16px' }} />
          <p style={{ color:'var(--clr-text-muted)' }}>{t('جارٍ تحميل الملف الشخصي…','Loading profile…')}</p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
        <div className="card" style={{ padding:32, textAlign:'center', maxWidth:400 }}>
          <Fi n="exclamation-circle" size={32} color="var(--clr-pink)" style={{ marginBottom:12 }}/>
          <p style={{ color:'var(--clr-text-secondary)', marginBottom:16 }}>{error}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>{t('إعادة المحاولة','Retry')}</button>
        </div>
      </main>
    )
  }

  return (
    <main>
      {/* Banner */}
      <div className="profile-banner" style={{ marginTop:'var(--nav-height)' }}>
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse 60% 80% at 30% 50%, rgba(0,201,167,0.2), transparent), radial-gradient(ellipse 50% 70% at 70% 50%, rgba(124,92,252,0.15), transparent)' }} />
        <div style={{ position:'absolute', inset:0, opacity:0.06, backgroundImage:'repeating-linear-gradient(45deg, var(--clr-primary) 0, var(--clr-primary) 1px, transparent 0, transparent 50%)', backgroundSize:'20px 20px' }} />
        <div className="orb" style={{ width:300, height:300, top:-100, insetInlineEnd:'20%', background:'var(--clr-primary)', opacity:0.18 }} />
      </div>

      {/* Profile Info */}
      <div style={{ background:'var(--clr-bg)', borderBottom:'1px solid var(--clr-border)' }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'flex-end', gap:24, paddingBottom:24, flexWrap:'wrap' }}>
            <div style={{ position:'relative', marginTop:-60, flexShrink:0 }}>
              <div style={{ width:120, height:120, borderRadius:'50%', border:'4px solid var(--clr-bg)', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.8rem', fontWeight:800, color:'#0C0A08', boxShadow:'var(--shadow-lg), var(--shadow-glow)' }}>{displayAvatar}</div>
              <div style={{ position:'absolute', bottom:8, insetInlineStart:8, width:18, height:18, background:'var(--clr-green)', borderRadius:'50%', border:'3px solid var(--clr-bg)', animation:'pulseBorder 2s ease-in-out infinite' }} />
            </div>
            <div style={{ flex:1, paddingBottom:4 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4, flexWrap:'wrap' }}>
                <h1 style={{ fontSize:'1.8rem', fontWeight:800 }}>{displayName}</h1>
                <div style={{ width:22, height:22, background:'var(--clr-primary)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.7rem', color:'#fff' }}>✓</div>
              </div>
              <div style={{ color:'var(--clr-text-muted)', fontFamily:'var(--font-code)', fontSize:'0.9rem', marginBottom:8 }}>@{displayHandle}</div>
              {displayBio && <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.92rem', maxWidth:500, lineHeight:1.7, marginBottom:12 }}>{displayBio}</p>}
              <div style={{ display:'flex', flexWrap:'wrap', gap:16 }}>
                {[
                  profileData?.country && { fi:'marker', textAr: profileData.country, textEn: profileData.country },
                  { fi:'calendar', textAr:'عضو في كود عربي', textEn:'Arab Code member' },
                ].filter(Boolean).map((m,i) => (
                  <span key={i} style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>
                    <Fi n={m.fi} size={12}/>{t(m.textAr, m.textEn)}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display:'flex', gap:10, paddingBottom:4, flexWrap:'wrap' }}>
              <button className={`btn ${following ? 'btn-outline' : 'btn-primary'}`} onClick={() => { setFollowing(f => !f); toast(t(following?'تم إلغاء المتابعة':'تمت المتابعة!', following?'Unfollowed':'Following!'), 'success') }}>
                {following ? <><Fi n="check" size={12}/> {t('تتابع','Following')}</> : t('متابعة','Follow')}
              </button>
              <button className="btn btn-outline" onClick={() => toast(t('تم إرسال الرسالة!','Message sent!'), 'success')}>{t('رسالة','Message')}</button>
              <button className="btn btn-ghost btn-icon" onClick={() => { navigator.clipboard.writeText(window.location.href); toast(t('تم نسخ الرابط!','Link copied!'), 'success') }} style={{display:'flex',alignItems:'center',justifyContent:'center'}}><Fi n="link" size={14}/></button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ background:'var(--clr-card)', borderBottom:'1px solid var(--clr-border)' }}>
        <div className="container">
          <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', padding:'4px 0' }}>
            {STATS.map((s,i) => (
              <div key={i} style={{ textAlign:'center', padding:'20px 8px' }}>
                <div style={{ fontSize:'1.8rem', fontWeight:800, background:'var(--grad-primary)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', lineHeight:1.2 }}>
                  {Number(s.v).toLocaleString()}
                </div>
                <div style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)', marginTop:4 }}>{t(s.labelAr, s.labelEn)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container" style={{ paddingTop:32, paddingBottom:96 }}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:40, alignItems:'start' }}>

          {/* Main */}
          <div>
            {/* Tabs */}
            <div style={{ display:'flex', gap:4, borderBottom:'1px solid var(--clr-border)', marginBottom:32, overflowX:'auto' }}>
              {tabs.map(tab => (
                <button key={tab.id} className={`profile-tab${activeTab === tab.id ? ' active' : ''}`} onClick={() => setActiveTab(tab.id)} style={{display:'flex',alignItems:'center',gap:6}}>
                  <Fi n={tab.fi} size={13}/>{t(tab.ar, tab.en)}
                </button>
              ))}
            </div>

            {/* Projects */}
            {activeTab === 'projects' && (
              mappedProjects.length === 0 ? (
                <div className="card" style={{ padding:48, textAlign:'center' }}>
                  <Fi n="folder" size={40} color="var(--clr-text-muted)" style={{ marginBottom:12 }}/>
                  <p style={{ color:'var(--clr-text-muted)' }}>{t('لا توجد مشاريع بعد','No projects yet')}</p>
                </div>
              ) : (
                <div className="grid-2">
                  {mappedProjects.map((p,i) => (
                    <div key={p.id ?? i} className="card" style={{ padding:20, cursor:'pointer' }}>
                      <div style={{ background:'#0a0c14', borderRadius:'var(--r-sm)', padding:14, fontFamily:'var(--font-code)', fontSize:'0.78rem', lineHeight:1.6, direction:'ltr', textAlign:'left', marginBottom:14, height:90, overflow:'hidden', position:'relative', border:'1px solid var(--clr-border)' }}
                        dangerouslySetInnerHTML={{ __html: p.code }} />
                      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8 }}>
                        <div>
                          <h4 style={{ fontSize:'0.95rem', marginBottom:4 }}>{t(p.titleAr, p.titleEn)}</h4>
                          <p style={{ fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>{t(p.descAr, p.descEn)}</p>
                        </div>
                        <span className={`badge ${p.badge}`} style={{display:'flex',alignItems:'center',gap:4}}>
                          {p.brand ? <FiBrand n={p.brand} size={11} color={p.iconColor}/> : <Fi n={p.fi} size={11} color={p.iconColor}/>}
                        </span>
                      </div>
                      <div style={{ display:'flex', gap:12, marginTop:14, paddingTop:14, borderTop:'1px solid var(--clr-border)', fontSize:'0.78rem', color:'var(--clr-text-secondary)', flexWrap:'wrap' }}>
                        <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="heart" solid size={11} color="#FF80B5"/> {p.likes}</span>
                        <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="eye" size={11}/> {p.views}</span>
                        <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="code-branch" size={11}/> {p.forks}</span>
                        <Link to="/editor" className="btn btn-ghost btn-sm" style={{ marginInlineStart:'auto' }} onClick={e => e.stopPropagation()}>{t('فتح','Open')}</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* Activity */}
            {activeTab === 'activity' && (
              <div className="card" style={{ padding:32 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
                  <h4 style={{display:'flex',alignItems:'center',gap:6}}><Fi n="calendar" size={14} color="var(--clr-primary)"/>{t('نشاط البرمجة – ٢٠٢٦','Coding Activity – 2026')}</h4>
                  <span style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)' }}>
                    {t(`${activeDays} يوم نشاط`, `${activeDays} active days`)}
                  </span>
                </div>
                <Heatmap activity={statsData?.activity || []} />
                <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:10, justifyContent:'flex-end', fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>
                  <span>{t('أقل','Less')}</span>
                  {['rgba(255,255,255,0.04)','rgba(0,201,167,0.15)','rgba(0,201,167,0.35)','rgba(0,201,167,0.6)','var(--clr-primary)'].map((bg,i) => (
                    <div key={i} style={{ width:12, height:12, borderRadius:2, background:bg }} />
                  ))}
                  <span>{t('أكثر','More')}</span>
                </div>

                <h4 style={{ margin:'32px 0 16px', display:'flex', alignItems:'center', gap:7 }}>
                  <Fi n="clock" size={15} color="var(--clr-primary)"/>{t('النشاط الأخير','Recent Activity')}
                </h4>
                {activityFeed.length === 0 ? (
                  <p style={{ color:'var(--clr-text-muted)', fontSize:'0.88rem', textAlign:'center', padding:'20px 0' }}>
                    {t('لا يوجد نشاط بعد','No activity yet')}
                  </p>
                ) : (
                  <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                    {activityFeed.map((a, i) => {
                      const isSubmission = a.type === 'submission'
                      return (
                        <div key={i} style={{ display:'flex', alignItems:'center', gap:14, padding:14, background:'var(--clr-surface)', borderRadius:'var(--r-sm)' }}>
                          <div style={{ width:32, height:32, borderRadius:'50%', background:'var(--clr-card)', border:'1px solid var(--clr-border)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <Fi n={isSubmission ? 'check-circle' : 'rocket'} solid={isSubmission} size={14} color={isSubmission ? '#80FFB5' : '#C2A0FD'}/>
                          </div>
                          <div style={{ flex:1 }}>
                            <div style={{ fontWeight:600, fontSize:'0.9rem' }}>
                              {isSubmission
                                ? t(`حلّ تحدي "${a.title_ar}"`, `Solved "${a.title_en}"`)
                                : t(`نشر مشروع "${a.title_ar}"`, `Published "${a.title_en}"`)
                              }
                            </div>
                            <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>
                              {relTime(a.created_at, t)}
                              {isSubmission && a.score > 0 && ` · +${a.score} ${t('نقطة','pts')}`}
                              {!isSubmission && a.likes > 0 && ` · ${a.likes} ${t('إعجاب','likes')}`}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Badges */}
            {activeTab === 'badges' && (
              <div className="grid-4">
                {BADGES.map((b,i) => (
                  <div key={i} className={`card badge-card${b.earned ? '' : ' locked'}`}>
                    <div style={{ width:52, height:52, borderRadius:'var(--r-md)', background: b.earned ? 'rgba(144,70,255,0.15)' : 'var(--clr-surface)', border:`1px solid ${b.earned ? 'rgba(144,70,255,0.3)' : 'var(--clr-border)'}`, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:10 }}>
                      <Fi n={b.fi} solid={b.earned} size={22} color={b.earned ? b.color : 'var(--clr-text-muted)'}/>
                    </div>
                    <div style={{ fontWeight:700, fontSize:'0.88rem', marginBottom:4 }}>{t(b.nameAr, b.nameEn)}</div>
                    <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)', lineHeight:1.5, marginBottom:10 }}>{t(b.descAr, b.descEn)}</div>
                    {b.earned && <span className={`badge ${b.cls}`} style={{ fontSize:'0.7rem' }}>{t('مكتسب','Earned')}</span>}
                    {!b.earned && b.prog && (
                      <>
                        <div className="progress-bar" style={{ marginTop:8 }}><div className="progress-fill" style={{ width:`${Math.min(100,(b.prog.a / b.prog.b) * 100)}%` }} /></div>
                        <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginTop:4 }}>{b.prog.a} / {b.prog.b}</div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Skills */}
            {activeTab === 'skills' && (
              <div className="card" style={{ padding:32 }}>
                <h4 style={{ marginBottom:32, display:'flex', alignItems:'center', gap:7 }}>
                  <Fi n="lightbulb" size={15} color="var(--clr-primary)"/>
                  {t('المهارات البرمجية','Programming Skills')}
                </h4>
                {SKILLS.length === 0 ? (
                  <p style={{ color:'var(--clr-text-muted)', textAlign:'center', padding:'20px 0' }}>
                    {t('انشر مشاريع لتظهر مهاراتك هنا','Publish projects to display your skills here')}
                  </p>
                ) : SKILLS.map((s,i) => (
                  <div key={i} className="skill-item" style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
                    <div style={{ width:130, fontWeight:600, fontSize:'0.85rem', flexShrink:0, display:'flex', alignItems:'center', gap:6 }}>
                      {s.brand ? <FiBrand n={s.brand} size={13} color={s.color}/> : <Fi n={s.fi || 'code'} size={13} color={s.color}/>}
                      {s.name}
                    </div>
                    <div className="progress-bar" style={{ flex:1 }}>
                      <div className="progress-fill" style={{ width:`${s.pct}%`, background:'var(--grad-primary)' }} />
                    </div>
                    <div style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)', width:36, textAlign:'end', fontFamily:'var(--font-code)' }}>{s.pct}%</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <aside style={{ position:'sticky', top:'calc(var(--nav-height) + 24px)', display:'flex', flexDirection:'column', gap:20 }}>

            {/* Languages Used */}
            <div className="card" style={{ padding:20 }}>
              <h4 style={{ marginBottom:20, display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="laptop" size={15} color="var(--clr-primary)"/>
                {t('اللغات المستخدمة','Languages Used')}
              </h4>
              {langStats.length === 0 ? (
                <p style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)', textAlign:'center' }}>
                  {t('لا توجد مشاريع بعد','No projects yet')}
                </p>
              ) : langStats.map((l, i) => (
                <div key={i} style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:'0.85rem', fontWeight:600, display:'flex', alignItems:'center', gap:5 }}>
                      {l.brand ? <FiBrand n={l.brand} size={12} color={l.color}/> : <Fi n={l.fi || 'code'} size={12} color={l.color}/>}
                      {l.name}
                    </span>
                    <span style={{ fontSize:'0.82rem', color:'var(--clr-primary)', fontFamily:'var(--font-code)' }}>
                      {t(`${l.count} مشروع`, `${l.count} project${l.count !== 1 ? 's' : ''}`)}
                    </span>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width:`${l.pct}%` }} /></div>
                </div>
              ))}
            </div>

            {/* Following / Suggested */}
            <div className="card" style={{ padding:20 }}>
              <h4 style={{ marginBottom:20, display:'flex', alignItems:'center', gap:6 }}>
                <Fi n="users" size={14} color="var(--clr-primary)"/>
                {t('يتابع','Following')}
              </h4>
              {followList.length === 0 ? (
                <p style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)', textAlign:'center' }}>
                  {t('لا يوجد متابَعون بعد','Not following anyone yet')}
                </p>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {followList.map((u, i) => (
                    <FollowRow key={u.id || i} u={u} t={t}
                      onFollow={(username, isNow) => {
                        if (!isNow) setFollowList(prev => prev.filter(x => x.username !== username))
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

          </aside>
        </div>
      </div>
    </main>
  )
}
