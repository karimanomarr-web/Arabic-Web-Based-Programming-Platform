import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { usersAPI } from '../services/api'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)

function langIcon(language) {
  if (!language) return { fi:'code', color:'#C2A0FD' }
  const l = language.toLowerCase()
  if (l.includes('python'))     return { brand:'python',     color:'#3B82F6' }
  if (l.includes('javascript')) return { brand:'javascript', color:'#F59E0B' }
  if (l.includes('html'))       return { brand:'html5',      color:'#F97316' }
  if (l.includes('c++') || l.includes('cpp')) return { fi:'code', color:'#8B5CF6' }
  if (l.includes('java'))       return { brand:'java',       color:'#F97316' }
  return { fi:'code', color:'#C2A0FD' }
}

export default function UserProfile() {
  const { username }    = useParams()
  const { t }           = useLang()
  const toast           = useToast()
  const { user, isLoggedIn } = useAuth()
  const navigate        = useNavigate()

  const [profile,   setProfile]   = useState(null)
  const [projects,  setProjects]  = useState([])
  const [stats,     setStats]     = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)
  const [following, setFollowing] = useState(false)
  const [activeTab, setActiveTab] = useState('projects')

  // Redirect to own profile if visiting own username
  useEffect(() => {
    if (user?.username && username === user.username) {
      navigate('/profile', { replace: true })
    }
  }, [user, username, navigate])

  useEffect(() => {
    document.title = `${username} – كود عربي`
  }, [username])

  useEffect(() => {
    let cancelled = false
    async function fetchAll() {
      setLoading(true); setError(null)
      try {
        const [profRes, projRes] = await Promise.all([
          usersAPI.getProfile(username),
          usersAPI.getProjects(username),
        ])
        if (cancelled) return
        const p = profRes.data?.user
        setProfile(p)
        setFollowing(p?.is_following || false)
        setProjects(projRes.data?.projects ?? [])
        if (p?.username) {
          usersAPI.getStats(p.username)
            .then(r => { if (!cancelled) setStats(r.data?.stats ?? r.data) })
            .catch(() => {})
        }
      } catch (err) {
        if (!cancelled) setError(err?.response?.data?.message || 'المستخدم غير موجود')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAll()
    return () => { cancelled = true }
  }, [username])

  const handleFollow = async () => {
    if (!isLoggedIn) { toast(t('سجّل دخولك أولاً','Please log in first'), 'error'); return }
    const next = !following
    setFollowing(next)
    try {
      await usersAPI.follow(username)
      toast(next ? t('تمت المتابعة!','Now following!') : t('تم إلغاء المتابعة','Unfollowed'), 'success')
    } catch {
      setFollowing(!next)
      toast(t('حدث خطأ','Error occurred'), 'error')
    }
  }

  if (loading) return (
    <main style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ width:48, height:48, border:'3px solid var(--clr-border)', borderTopColor:'var(--clr-primary)', borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 16px' }} />
        <p style={{ color:'var(--clr-text-muted)' }}>{t('جارٍ التحميل…','Loading…')}</p>
      </div>
    </main>
  )

  if (error) return (
    <main style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh' }}>
      <div className="card" style={{ padding:32, textAlign:'center', maxWidth:400 }}>
        <Fi n="user-slash" size={32} color="var(--clr-pink)" style={{ marginBottom:12 }}/>
        <p style={{ color:'var(--clr-text-secondary)', marginBottom:16 }}>{error}</p>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>{t('رجوع','Go Back')}</button>
      </div>
    </main>
  )

  const displayName   = profile?.display_name || profile?.username || username
  const displayAvatar = displayName?.charAt(0)?.toUpperCase() || '؟'
  const solved        = parseInt(stats?.solved || profile?.solved_count || 0)
  const successRate   = parseInt(stats?.total_submissions) > 0
    ? Math.round((solved / parseInt(stats.total_submissions)) * 100) : 0

  const STATS = [
    { v: profile?.streak         ?? 0, fi:'fire',         labelAr:'أيام متتالية', labelEn:'Day Streak' },
    { v: profile?.followers_count ?? 0, fi:'users',        labelAr:'متابعاً',       labelEn:'Followers'  },
    { v: profile?.points          ?? 0, fi:'star',         labelAr:'نقاط',           labelEn:'Points'     },
    { v: profile?.projects_count  ?? projects.length, fi:'folder', labelAr:'مشروعاً', labelEn:'Projects' },
    { v: solved,                         fi:'check-circle', labelAr:'تحدياً محلولاً', labelEn:'Solved'    },
  ]

  const tabs = [
    { id:'projects', fi:'folder',          ar:'المشاريع', en:'Projects' },
    { id:'stats',    fi:'chart-histogram', ar:'الإحصائيات', en:'Stats'  },
  ]

  return (
    <main>
      {/* Banner */}
      <div className="profile-banner" style={{ marginTop:'var(--nav-height)' }}>
        <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse 60% 80% at 30% 50%, rgba(0,201,167,0.15), transparent), radial-gradient(ellipse 50% 70% at 70% 50%, rgba(124,92,252,0.1), transparent)' }} />
        <div className="orb" style={{ width:280, height:280, top:-80, insetInlineEnd:'20%', background:'var(--clr-primary)', opacity:0.15 }} />
      </div>

      {/* Profile Info */}
      <div style={{ background:'var(--clr-bg)', borderBottom:'1px solid var(--clr-border)' }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'flex-end', gap:24, paddingBottom:24, flexWrap:'wrap' }}>
            <div style={{ position:'relative', marginTop:-60, flexShrink:0 }}>
              <div style={{ width:110, height:110, borderRadius:'50%', border:'4px solid var(--clr-bg)', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.5rem', fontWeight:800, color:'#0C0A08', boxShadow:'var(--shadow-lg)' }}>
                {displayAvatar}
              </div>
              <div style={{ position:'absolute', bottom:8, insetInlineStart:8, width:16, height:16, background:'var(--clr-green)', borderRadius:'50%', border:'3px solid var(--clr-bg)' }} />
            </div>

            <div style={{ flex:1, paddingBottom:4 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:4, flexWrap:'wrap' }}>
                <h1 style={{ fontSize:'1.7rem', fontWeight:800 }}>{displayName}</h1>
                <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'2px 10px', background:'var(--clr-primary-dim)', border:'1px solid var(--clr-border-glow)', borderRadius:'var(--r-full)', fontSize:'0.75rem', color:'var(--clr-primary)', fontWeight:700 }}>
                  <Fi n="star" solid size={10} color="var(--clr-primary)"/>
                  {t(`المستوى ${profile?.level || 1}`, `Level ${profile?.level || 1}`)}
                </span>
              </div>
              <div style={{ color:'var(--clr-text-muted)', fontFamily:'var(--font-code)', fontSize:'0.88rem', marginBottom:8 }}>@{profile?.username}</div>
              {profile?.bio && <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.9rem', maxWidth:480, lineHeight:1.7, marginBottom:10 }}>{profile.bio}</p>}
              <div style={{ display:'flex', flexWrap:'wrap', gap:14 }}>
                {profile?.country && (
                  <span style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>
                    <Fi n="marker" size={12}/>{profile.country}
                  </span>
                )}
                <span style={{ display:'flex', alignItems:'center', gap:5, fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>
                  <Fi n="calendar" size={12}/>
                  {t('عضو منذ ','Member since ')}
                  {new Date(profile?.created_at).getFullYear()}
                </span>
              </div>
            </div>

            <div style={{ display:'flex', gap:10, paddingBottom:4 }}>
              <button
                className={`btn ${following ? 'btn-outline' : 'btn-primary'}`}
                onClick={handleFollow}
              >
                {following
                  ? <><Fi n="check" size={12}/> {t('تتابع','Following')}</>
                  : t('متابعة','Follow')
                }
              </button>
              <button className="btn btn-ghost btn-icon" onClick={() => { navigator.clipboard.writeText(window.location.href); toast(t('تم نسخ الرابط!','Link copied!'), 'success') }} style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
                <Fi n="link" size={14}/>
              </button>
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
        {/* Tabs */}
        <div style={{ display:'flex', gap:4, borderBottom:'1px solid var(--clr-border)', marginBottom:32 }}>
          {tabs.map(tab => (
            <button key={tab.id} className={`profile-tab${activeTab === tab.id ? ' active' : ''}`} onClick={() => setActiveTab(tab.id)} style={{display:'flex',alignItems:'center',gap:6}}>
              <Fi n={tab.fi} size={13}/>{t(tab.ar, tab.en)}
            </button>
          ))}
        </div>

        {/* Projects Tab */}
        {activeTab === 'projects' && (
          projects.length === 0 ? (
            <div className="card" style={{ padding:48, textAlign:'center' }}>
              <Fi n="folder" size={40} color="var(--clr-text-muted)" style={{ marginBottom:12 }}/>
              <p style={{ color:'var(--clr-text-muted)' }}>{t('لا توجد مشاريع عامة بعد','No public projects yet')}</p>
            </div>
          ) : (
            <div className="grid-2">
              {projects.map((p, i) => {
                const icon = langIcon(p.language)
                return (
                  <div key={p.id || i} className="card" style={{ padding:20 }}>
                    <div style={{ background:'#0a0c14', borderRadius:'var(--r-sm)', padding:14, fontFamily:'var(--font-code)', fontSize:'0.78rem', lineHeight:1.6, direction:'ltr', textAlign:'left', marginBottom:14, height:90, overflow:'hidden', border:'1px solid var(--clr-border)' }}
                      dangerouslySetInnerHTML={{ __html: p.code
                        ? p.code.slice(0, 200)
                        : `<span class="c-comment"># ${p.title_en || p.title_ar}</span>` }} />
                    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8 }}>
                      <div>
                        <h4 style={{ fontSize:'0.95rem', marginBottom:4 }}>{t(p.title_ar || '', p.title_en || '')}</h4>
                        <p style={{ fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>{t(p.description_ar || p.language || '', p.description_en || p.language || '')}</p>
                      </div>
                      <span className="badge badge-primary" style={{display:'flex',alignItems:'center',gap:4}}>
                        {icon.brand ? <FiBrand n={icon.brand} size={11} color={icon.color}/> : <Fi n={icon.fi||'code'} size={11} color={icon.color}/>}
                      </span>
                    </div>
                    <div style={{ display:'flex', gap:12, marginTop:14, paddingTop:14, borderTop:'1px solid var(--clr-border)', fontSize:'0.78rem', color:'var(--clr-text-secondary)' }}>
                      <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="heart" solid size={11} color="#FF80B5"/> {p.likes ?? 0}</span>
                      <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="eye" size={11}/> {p.views ?? 0}</span>
                      <span style={{display:'flex',alignItems:'center',gap:4}}><Fi n="code-branch" size={11}/> {p.forks ?? 0}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24 }}>
            <div className="card" style={{ padding:24 }}>
              <h4 style={{ marginBottom:20, display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="chart-histogram" size={15} color="var(--clr-primary)"/>
                {t('تفاصيل الحل','Solve Details')}
              </h4>
              {[
                { diff:'easy',   ar:'سهل',   en:'Easy',   a: parseInt(stats?.byDifficulty?.easy   || 0), c:'var(--clr-green)'  },
                { diff:'medium', ar:'متوسط', en:'Medium', a: parseInt(stats?.byDifficulty?.medium || 0), c:'var(--clr-accent)' },
                { diff:'hard',   ar:'صعب',   en:'Hard',   a: parseInt(stats?.byDifficulty?.hard   || 0), c:'var(--clr-red)'    },
              ].map(s => (
                <div key={s.diff} style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                    <span style={{ fontSize:'0.85rem' }}>{t(s.ar, s.en)}</span>
                    <span style={{ fontSize:'0.85rem', color:s.c, fontWeight:700 }}>{s.a}</span>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width:`${Math.min(100, s.a * 5)}%`, background:s.c }} /></div>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding:24 }}>
              <h4 style={{ marginBottom:20, display:'flex', alignItems:'center', gap:7 }}>
                <Fi n="trophy" solid size={15} color="#F59E0B"/>
                {t('ملخص الأداء','Performance Summary')}
              </h4>
              {[
                { labelAr:'إجمالي التحديات المحلولة', labelEn:'Total Solved',   v: solved },
                { labelAr:'إجمالي المحاولات',          labelEn:'Total Attempts', v: parseInt(stats?.total_submissions || 0) },
                { labelAr:'نسبة النجاح',               labelEn:'Success Rate',   v: `${successRate}%` },
                { labelAr:'النقاط المكتسبة',           labelEn:'Points Earned',  v: parseInt(stats?.total_score || profile?.points || 0) },
              ].map((s, i) => (
                <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom: i < 3 ? '1px solid var(--clr-border)' : 'none' }}>
                  <span style={{ fontSize:'0.85rem', color:'var(--clr-text-secondary)' }}>{t(s.labelAr, s.labelEn)}</span>
                  <span style={{ fontSize:'0.88rem', fontWeight:700, color:'var(--clr-primary)' }}>{s.v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
