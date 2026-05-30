import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { challengesAPI, usersAPI, configAPI } from '../services/api'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)

const LANG_META = {
  'Python':  { brand:'python',     color:'#3B82F6' },
  'JS':      { brand:'javascript', color:'#F59E0B' },
  'C++':     { icon:'code',        color:'#8B5CF6' },
  'Java':    { brand:'java',       color:'#EF4444' },
  'HTML':    { brand:'html5',      color:'#F97316' },
}
function LangTag({ label }) {
  const m = LANG_META[label] || {}
  return (
    <span className="tag" style={{ display:'inline-flex', alignItems:'center', gap:4 }}>
      {m.brand ? <FiBrand n={m.brand} size={10} color={m.color}/> : <Fi n={m.icon||'code'} size={10} color={m.color}/>}
      {label}
    </span>
  )
}

const CATS = [
  { id:'all',     cat:null,                    fi:'globe',        ar:'الكل',                 en:'All' },
  { id:'algo',    cat:'algorithm',             fi:'settings',     ar:'خوارزميات',            en:'Algorithms' },
  { id:'ds',      cat:'data_structures',       fi:'sitemap',      ar:'هياكل البيانات',       en:'Data Structures' },
  { id:'web',     cat:'web',                   fi:'browser',      ar:'تطوير الويب',          en:'Web Dev' },
  { id:'ai',      cat:'ai',                    fi:'robot',        ar:'ذكاء اصطناعي',         en:'AI / ML' },
  { id:'math',    cat:'math',                  fi:'calculator',   ar:'الرياضيات',            en:'Mathematics' },
  { id:'strings', cat:'strings',               fi:'text',         ar:'السلاسل النصية',       en:'Strings' },
  { id:'dp',      cat:'dynamic_programming',   fi:'puzzle-piece', ar:'البرمجة الديناميكية',  en:'Dynamic Programming' },
]

function Countdown({ targetDate }) {
  const calcTime = useCallback(() => {
    if (targetDate) {
      const diff = Math.max(0, Math.floor((new Date(targetDate) - Date.now()) / 1000))
      return { h: Math.floor(diff / 3600) % 24, m: Math.floor(diff / 60) % 60, s: diff % 60 }
    }
    return { h: 3, m: 27, s: 44 }
  }, [targetDate])

  const [time, setTime] = useState(calcTime)

  useEffect(() => {
    if (targetDate) {
      setTime(calcTime())
    }
    const id = setInterval(() => {
      if (targetDate) {
        setTime(calcTime())
      } else {
        setTime(prev => {
          let { h, m, s } = prev
          s--
          if (s < 0) { s = 59; m-- }
          if (m < 0) { m = 59; h-- }
          if (h < 0) { h = 23 }
          return { h, m, s }
        })
      }
    }, 1000)
    return () => clearInterval(id)
  }, [targetDate, calcTime])

  const pad = n => String(n).padStart(2, '0')
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
      {[{ v:time.h, ar:'ساعة', en:'Hours' }, { v:time.m, ar:'دقيقة', en:'Min' }, { v:time.s, ar:'ثانية', en:'Sec' }].map((u, i) => (
        <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
          {i > 0 && <span style={{ fontSize:'1.5rem', fontWeight:800, color:'var(--clr-accent)', opacity:.5 }}>:</span>}
          <div className="countdown-unit">
            <div className="countdown-value">{pad(u.v)}</div>
            <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginTop:4 }}>{u.ar}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ── Skeleton for challenge card loading ── */
function ChallengeSkeleton() {
  return (
    <div className="card challenge-card" style={{ opacity:0.5, pointerEvents:'none' }}>
      <div style={{ width:48, height:48, borderRadius:'var(--r-sm)', background:'var(--clr-border)', flexShrink:0 }} />
      <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', gap:8 }}>
        <div style={{ height:14, borderRadius:4, background:'var(--clr-border)', width:'60%' }} />
        <div style={{ height:12, borderRadius:4, background:'var(--clr-border)', width:'40%' }} />
      </div>
      <div style={{ width:64, height:30, borderRadius:'var(--r-full)', background:'var(--clr-border)', flexShrink:0 }} />
    </div>
  )
}

/* ── Map API response to card shape ── */
function mapChallenge(c, solvedSet, index) {
  const diffMap = { easy:'سهل', medium:'متوسط', hard:'صعب' }
  const diffEnMap = { easy:'Easy', medium:'Medium', hard:'Hard' }
  const langs = Array.isArray(c.languages) ? c.languages : (c.language ? [c.language] : [])
  const solvedByUser = c.solved ?? solvedSet?.has(c.id) ?? false
  return {
    id:        c.id,
    n:         index != null ? `#${index + 1}` : `#${String(c.id).slice(0, 6)}`,
    titleAr:   c.title_ar || c.title || '',
    titleEn:   c.title_en || c.title || '',
    diff:      c.difficulty || 'easy',
    diffAr:    diffMap[c.difficulty] || 'سهل',
    diffEn:    diffEnMap[c.difficulty] || 'Easy',
    langs,
    pts:       c.points ?? 0,
    attemptsAr: `${(c.attempts || 0).toLocaleString('ar-EG')} محاولة`,
    attemptsEn: `${(c.attempts || 0).toLocaleString()} attempts`,
    solversAr: `${(c.solved_count || 0).toLocaleString('ar-EG')} محلول`,
    solversEn: `${(c.solved_count || 0).toLocaleString()} solved`,
    solved:    solvedByUser,
    isDaily:   c.is_daily ?? false,
  }
}

export default function Challenges() {
  const { t } = useLang()
  const toast = useToast()
  const { isLoggedIn } = useAuth()

  const [activeCat,  setActiveCat]  = useState('all')
  const [activeDiff, setActiveDiff] = useState('')
  const [search,     setSearch]     = useState('')

  const [challenges,      setChallenges]      = useState([])
  const [loading,         setLoading]         = useState(true)
  const [dailyChallenge,  setDailyChallenge]  = useState(null)
  const [solvedSet,       setSolvedSet]       = useState(null)
  const [userStats,       setUserStats]       = useState(null)
  const [categoryCounts,  setCategoryCounts]  = useState({})
  const [diffTotals,      setDiffTotals]      = useState({ easy:0, medium:0, hard:0 })
  const [totalChallenges, setTotalChallenges] = useState(0)
  const [rankTitles,      setRankTitles]      = useState([])

  useEffect(() => { document.title = t('التحديات – كود عربي', 'Challenges – Arab Code') }, [t])

  /* ── Fetch challenges when filters change ── */
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const params = { limit: 20 }
    if (activeDiff) params.difficulty = activeDiff
    if (search)     params.search     = search
    if (activeCat && activeCat !== 'all') {
      const catObj = CATS.find(c => c.id === activeCat)
      if (catObj?.cat) params.category = catObj.cat
    }

    challengesAPI.list(params)
      .then(({ data }) => {
        if (cancelled) return
        const list = Array.isArray(data) ? data : (data.challenges || data.data || [])
        setChallenges(list.map((c, idx) => mapChallenge(c, solvedSet, idx)))
      })
      .catch(() => {
        if (!cancelled) setChallenges([])
      })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [activeDiff, search, activeCat]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Fetch daily challenge ── */
  useEffect(() => {
    challengesAPI.daily()
      .then(({ data }) => setDailyChallenge(data?.challenge || data || null))
      .catch(() => setDailyChallenge(null))
  }, [])

  /* ── Fetch user progress & stats if logged in ── */
  useEffect(() => {
    if (!isLoggedIn) return

    challengesAPI.progress()
      .then(({ data }) => {
        const rows = Array.isArray(data) ? data : (data.progress || [])
        const ids  = rows.filter(r => r.status === 'accepted').map(r => r.challenge_id ?? r.id)
        setSolvedSet(new Set(ids))
      })
      .catch(() => setSolvedSet(null))

    usersAPI.getMe()
      .then(async ({ data }) => {
        const user = data?.user
        if (!user) return
        let merged = { ...user }
        try {
          const statsRes = await usersAPI.getStats(user.username)
          const s = statsRes.data?.stats
          if (s) {
            merged.easy_solved   = Number(s.byDifficulty?.easy   ?? 0)
            merged.medium_solved = Number(s.byDifficulty?.medium  ?? 0)
            merged.hard_solved   = Number(s.byDifficulty?.hard    ?? 0)
            merged.success_rate  = Number(s.total_submissions) > 0
              ? (Number(s.solved) / Number(s.total_submissions)) * 100
              : 0
          }
        } catch {}
        setUserStats(merged)
      })
      .catch(() => setUserStats(null))
  }, [isLoggedIn])

  /* ── Fetch rank titles ── */
  useEffect(() => {
    configAPI.ranks()
      .then(({ data }) => setRankTitles(data.ranks || []))
      .catch(() => {})
  }, [])

  /* ── Fetch category & difficulty counts ── */
  useEffect(() => {
    challengesAPI.categories()
      .then(({ data }) => {
        if (!data.success) return
        const counts = {}
        ;(data.categories || []).forEach(r => { counts[r.category] = parseInt(r.count) })
        setCategoryCounts(counts)
        const diffs = { easy:0, medium:0, hard:0 }
        ;(data.difficulties || []).forEach(r => { diffs[r.difficulty] = parseInt(r.count) })
        setDiffTotals(diffs)
        setTotalChallenges(data.total || 0)
      })
      .catch(() => {})
  }, [])

  /* ── Re-map challenges when solvedSet arrives ── */
  useEffect(() => {
    if (solvedSet === null) return
    setChallenges(prev => prev.map(c => ({ ...c, solved: solvedSet.has(c.id) })))
  }, [solvedSet])

  const diffColor = d => d === 'easy' ? 'var(--clr-green)' : d === 'medium' ? 'var(--clr-accent)' : 'var(--clr-red)'
  const diffBg    = d => d === 'easy' ? 'rgba(0,230,118,0.15)' : d === 'medium' ? 'rgba(245,166,35,0.15)' : 'rgba(255,76,76,0.15)'

  /* ── Resolved daily banner data (API or fallback) ── */
  const daily = dailyChallenge ? mapChallenge(dailyChallenge, solvedSet) : null

  /* ── Stats from API or hardcoded fallback ── */
  const level       = userStats?.level ?? 1
  // points = XP; each level = 500 pts
  const xp          = userStats?.points ?? 0
  const xpNext      = (userStats?.level ?? 1) * 500
  const xpBase      = ((userStats?.level ?? 1) - 1) * 500
  const xpPct       = xpNext > xpBase ? Math.min(100, Math.round(((xp - xpBase) / (xpNext - xpBase)) * 100)) : 0

  const ranks        = rankTitles.length ? rankTitles : [{ min:1, ar:'مبتدئ', en:'Beginner' }]
  const rankEntry    = [...ranks].reverse().find(r => level >= r.min) || ranks[0]
  const rankTitle    = rankEntry.ar
  const rankTitleEn  = rankEntry.en

  const totalSolved  = userStats?.solved_count ?? 0
  const successRate  = userStats?.success_rate != null
    ? `${Math.round(userStats.success_rate)}٪`
    : userStats
      ? (userStats.total_submissions > 0
          ? `${Math.round((userStats.solved_count / userStats.total_submissions) * 100)}٪`
          : '—')
      : '—'
  const totalPoints  = userStats?.points ?? 0
  const streak       = userStats?.streak ?? 0
  const easySolved   = userStats?.easy_solved   ?? 0
  const easyTotal    = diffTotals.easy   || 0
  const medSolved    = userStats?.medium_solved  ?? 0
  const medTotal     = diffTotals.medium || 0
  const hardSolved   = userStats?.hard_solved   ?? 0
  const hardTotal    = diffTotals.hard   || 0
  const leaderRank   = userStats ? `#${totalSolved}` : '—'

  return (
    <main>
      {/* Hero */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', padding:'calc(var(--nav-height) + 48px) 0 48px', position:'relative', overflow:'hidden' }}>
        <div className="orb" style={{ width:400, height:400, top:-150, insetInlineStart:-100, background:'var(--clr-accent)', opacity:0.08 }} />
        <div className="container" style={{ textAlign:'center', position:'relative', zIndex:1 }}>
          <div className="section-tag" style={{ justifyContent:'center' }}><Fi n="trophy" size={14} color="var(--clr-primary)" style={{marginInlineEnd:6}}/>{t('التحديات البرمجية','Coding Challenges')}</div>
          <h1 style={{ fontSize:'clamp(2rem,5vw,3.5rem)', fontWeight:900, marginBottom:16 }}>
            {t('اختبر مهاراتك، ','Test Your Skills, ')}
            <span className="text-accent-gradient">{t('ارتقِ في الترتيب','Rise in Rank')}</span>
          </h1>
          <p style={{ color:'var(--clr-text-secondary)', maxWidth:520, margin:'0 auto', lineHeight:1.8 }}>
            {t(
              `أكثر من ${totalChallenges > 0 ? totalChallenges.toLocaleString('ar-EG') : '...'} تحدي برمجي مصنّف حسب المستوى واللغة. حلّ التحدي، اكسب النقاط، وتصدّر القائمة.`,
              `Over ${totalChallenges > 0 ? totalChallenges.toLocaleString() : '...'} challenges sorted by level and language. Solve, earn points, and top the leaderboard.`
            )}
          </p>
        </div>
      </div>

      <div className="container" style={{ paddingTop:40, paddingBottom:96 }}>
        {/* Daily Banner */}
        <div className="daily-banner" style={{ flexWrap:'wrap' }}>
          <div style={{ flex:1, minWidth:250 }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 14px', background:'var(--clr-accent-dim)', border:'1px solid rgba(245,166,35,0.4)', borderRadius:'var(--r-full)', color:'var(--clr-accent)', fontSize:'0.8rem', fontWeight:700, marginBottom:14 }}>
              <Fi n="bolt" size={12} color="var(--clr-accent)" style={{marginInlineEnd:4}}/>{t('تحدي اليوم','Daily Challenge')}
            </div>
            <h2 style={{ fontSize:'1.6rem', fontWeight:800, marginBottom:12 }}>
              {daily
                ? t(daily.titleAr, daily.titleEn)
                : <span style={{ color:'var(--clr-text-muted)', fontSize:'1.2rem' }}>{t('جارٍ تحميل التحدي...','Loading challenge...')}</span>
              }
            </h2>
            {daily && (
              <div style={{ display:'flex', alignItems:'center', gap:12, flexWrap:'wrap', marginBottom:20 }}>
                <span className={`badge badge-${daily.diff}`}>{t(daily.diffAr, daily.diffEn)}</span>
                {daily.langs.map(l => <LangTag key={l} label={l}/>)}
                <span style={{ color:'var(--clr-accent)', fontWeight:700, fontFamily:'var(--font-code)' }}>+{daily.pts} {t('نقطة','pts')}</span>
                <span style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)' }}>· {t(daily.attemptsAr, daily.attemptsEn)}</span>
              </div>
            )}
            <button className="btn btn-accent" style={{display:'inline-flex',alignItems:'center',gap:6}}
              onClick={() => {
                if (daily) sessionStorage.setItem('activeChallenge', JSON.stringify({ id: daily.id, titleAr: daily.titleAr, titleEn: daily.titleEn, diff: daily.diff, pts: daily.pts }))
                window.location.href = '/editor'
              }}>
              <Fi n="bolt" size={13}/>{t('حلّ الآن','Solve Now')}
            </button>
          </div>
          <div>
            <p style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)', marginBottom:8, textAlign:'center' }}>{t('ينتهي خلال','Ends in')}</p>
            <Countdown targetDate={dailyChallenge?.expires_at || dailyChallenge?.deadline || null} />
          </div>
        </div>

        {/* Layout */}
        <div style={{ display:'grid', gridTemplateColumns:'220px 1fr 260px', gap:32, alignItems:'start' }}>

          {/* Category Sidebar */}
          <aside style={{ position:'sticky', top:'calc(var(--nav-height) + 16px)' }}>
            <div className="card" style={{ padding:12 }}>
              <div style={{ padding:'8px 14px', fontSize:'0.72rem', fontWeight:700, color:'var(--clr-text-muted)', textTransform:'uppercase', letterSpacing:1 }}>{t('الفئات','Categories')}</div>
              {CATS.map(c => (
                <button key={c.id} onClick={() => setActiveCat(c.id)}
                  style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 14px', borderRadius:'var(--r-sm)', cursor:'pointer', transition:'all var(--t-normal)', fontFamily:'inherit', fontWeight:500, fontSize:'0.9rem', marginBottom:2, background: activeCat === c.id ? 'var(--clr-primary-dim)' : 'transparent', border: activeCat === c.id ? '1px solid var(--clr-border-glow)' : '1px solid transparent', color: activeCat === c.id ? 'var(--clr-primary)' : 'var(--clr-text-secondary)' }}>
                  <Fi n={c.fi} size={14} color={activeCat===c.id ? 'var(--clr-primary)' : 'var(--clr-text-muted)'}/>
                  <span style={{ flex:1, textAlign:'start' }}>{t(c.ar, c.en)}</span>
                  <span style={{ fontSize:'0.75rem', background:'var(--clr-card)', padding:'2px 8px', borderRadius:'var(--r-full)', fontFamily:'var(--font-code)' }}>
                    {c.id === 'all' ? totalChallenges.toLocaleString() : (categoryCounts[c.cat] || 0).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>
          </aside>

          {/* Challenges List */}
          <div>
            {/* Search + Diff Filter */}
            <div style={{ display:'flex', gap:12, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}>
              <div style={{ position:'relative', flex:1, minWidth:200 }}>
                <input className="input" placeholder={t('ابحث عن تحدي...','Search challenge...')} value={search} onChange={e => setSearch(e.target.value)} style={{ paddingInlineEnd:40 }} />
                <span style={{ position:'absolute', top:'50%', insetInlineEnd:12, transform:'translateY(-50%)', color:'var(--clr-text-muted)', display:'flex' }}><Fi n="search" size={14}/></span>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                {[{id:'',ar:'الكل',en:'All'},{id:'easy',ar:'سهل',en:'Easy'},{id:'medium',ar:'متوسط',en:'Medium'},{id:'hard',ar:'صعب',en:'Hard'}].map(d => (
                  <button key={d.id} onClick={() => setActiveDiff(d.id)}
                    style={{ padding:'7px 14px', background: activeDiff === d.id ? (d.id ? diffBg(d.id) : 'var(--clr-primary-dim)') : 'var(--clr-card)', border:`1px solid ${activeDiff === d.id ? (d.id ? diffColor(d.id) : 'var(--clr-primary)') : 'var(--clr-border)'}`, borderRadius:'var(--r-full)', fontSize:'0.8rem', fontWeight:600, cursor:'pointer', fontFamily:'inherit', color: activeDiff === d.id ? (d.id ? diffColor(d.id) : 'var(--clr-primary)') : 'var(--clr-text-secondary)', transition:'all var(--t-normal)' }}>
                    {t(d.ar, d.en)}
                  </button>
                ))}
              </div>
            </div>

            {/* Cards */}
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <ChallengeSkeleton key={i} />)
            ) : challenges.length === 0 ? (
              <div style={{ textAlign:'center', padding:'60px 0', color:'var(--clr-text-muted)' }}>
                <Fi n="inbox" size={40} style={{ marginBottom:12, opacity:0.4 }}/>
                <p>{t('لا توجد تحديات مطابقة','No matching challenges found')}</p>
              </div>
            ) : (
              challenges.map(c => (
                <div key={c.id} className={`card challenge-card${c.solved ? ' solved' : ''}`}
                  style={{ borderInlineEndColor: c.solved ? 'var(--clr-green)' : 'transparent' }}
                  onClick={() => {
                    sessionStorage.setItem('activeChallenge', JSON.stringify({ id: c.id, titleAr: c.titleAr, titleEn: c.titleEn, diff: c.diff, pts: c.pts }))
                    window.location.href = '/editor'
                  }}>
                  <div style={{ width:48, height:48, display:'flex', alignItems:'center', justifyContent:'center', borderRadius:'var(--r-sm)', fontWeight:800, fontFamily:'var(--font-code)', fontSize:'0.95rem', flexShrink:0, background: diffBg(c.diff), color: diffColor(c.diff) }}>{c.n}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:'0.95rem', marginBottom:6, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{t(c.titleAr, c.titleEn)}</div>
                    <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                      <span className={`badge badge-${c.diff}`}>{t(c.diffAr, c.diffEn)}</span>
                      {c.langs.map(l => <LangTag key={l} label={l}/>)}
                      <span style={{ fontSize:'0.82rem', color:'var(--clr-accent)', fontWeight:700, fontFamily:'var(--font-code)' }}>+{c.pts} {t('نقطة','pts')}</span>
                      <span style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>{t(c.solversAr, c.solversEn)}</span>
                    </div>
                  </div>
                  <div style={{ flexShrink:0 }}>
                    {c.solved ? (
                      <div style={{ width:32, height:32, background:'rgba(0,230,118,0.15)', border:'1px solid var(--clr-green)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-green)' }}>✓</div>
                    ) : (
                      <button className={`btn btn-sm ${c.isDaily ? 'btn-accent' : 'btn-primary'}`} onClick={e => {
                        e.stopPropagation()
                        sessionStorage.setItem('activeChallenge', JSON.stringify({ id: c.id, titleAr: c.titleAr, titleEn: c.titleEn, diff: c.diff, pts: c.pts }))
                        window.location.href = '/editor'
                      }}>
                        {c.isDaily && <Fi n="bolt" size={11} style={{marginInlineEnd:4}}/>}{t('حلّ','Solve')}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Stats Sidebar */}
          <aside style={{ position:'sticky', top:'calc(var(--nav-height) + 16px)', display:'flex', flexDirection:'column', gap:20 }}>
            {/* Level ring */}
            <div className="card" style={{ padding:24, textAlign:'center' }}>
              <div className="level-ring" style={{ background:`conic-gradient(var(--clr-primary) 0% ${xpPct}%, rgba(255,255,255,0.06) ${xpPct}% 100%)` }}>
                <div className="level-ring-inner">
                  <div style={{ fontSize:'1.5rem', fontWeight:800, color:'var(--clr-primary)', lineHeight:1 }}>{level}</div>
                  <div style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)', marginTop:2 }}>{t('المستوى','Level')}</div>
                </div>
              </div>
              <div style={{ fontSize:'1.05rem', fontWeight:700, marginBottom:4, display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
                <Fi n="star" solid size={14} color="#F59E0B"/>
                {t(rankTitle, rankTitleEn)}
              </div>
              <div style={{ fontSize:'0.85rem', color:'var(--clr-text-secondary)', marginBottom:16 }}>{xp.toLocaleString()} / {xpNext.toLocaleString()} XP</div>
              <div className="progress-bar" style={{ marginBottom:4 }}><div className="progress-fill" style={{ width:`${xpPct}%` }} /></div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.72rem', color:'var(--clr-text-muted)', marginBottom:20 }}>
                <span>{xp.toLocaleString()} XP</span>
                <span>{t(`${(xpNext - xp).toLocaleString()} للمستوى التالي`, `${(xpNext - xp).toLocaleString()} to next level`)}</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                {[
                  { v: totalSolved,  l: t('محلول','Solved')  },
                  { v: successRate,  l: t('نجاح','Success')  },
                  { v: totalPoints,  l: t('نقاطي','Points')  },
                  { v: leaderRank,   l: t('الترتيب','Rank')  },
                ].map((s,i) => (
                  <div key={i} style={{ background:'var(--clr-surface)', borderRadius:'var(--r-sm)', padding:10, textAlign:'center' }}>
                    <div style={{ fontSize:'1.2rem', fontWeight:800, color:'var(--clr-primary)' }}>{s.v}</div>
                    <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginTop:2 }}>{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Streak */}
            <div className="card" style={{ padding:24, textAlign:'center' }}>
              <Fi n="fire" size={28} color="#F59E0B" style={{ marginBottom:4 }}/>
              <div style={{ fontSize:'3rem', fontWeight:900, background:'var(--grad-accent)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', lineHeight:1 }}>{streak}</div>
              <p style={{ margin:'8px 0 16px', color:'var(--clr-text-secondary)', fontSize:'0.85rem' }}>{t('أيام متتالية','Day Streak')}</p>
              <div style={{ display:'flex', justifyContent:'center', gap:6 }}>
                {['س','أ','إ','ث','ر','خ','ج'].map((d, i) => (
                  <div key={d} style={{ width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.65rem', fontWeight:700, background: i < (streak % 7 || 7) ? 'var(--clr-primary)' : 'transparent', border: i < (streak % 7 || 7) ? 'none' : '1px solid var(--clr-accent)', color: i < (streak % 7 || 7) ? '#fff' : 'var(--clr-accent)' }}>{d}</div>
                ))}
              </div>
            </div>

            {/* Breakdown */}
            <div className="card" style={{ padding:20 }}>
              <h4 style={{ marginBottom:20, display:'flex', alignItems:'center', gap:7 }}><Fi n="chart-histogram" size={15} color="var(--clr-primary)"/>{t('تفاصيل الحل','Solve Details')}</h4>
              {[
                { diff:'easy',   ar:'سهل',   en:'Easy',   a: easySolved, b: easyTotal, c:'var(--clr-green)'  },
                { diff:'medium', ar:'متوسط', en:'Medium', a: medSolved,  b: medTotal,  c:'var(--clr-accent)' },
                { diff:'hard',   ar:'صعب',   en:'Hard',   a: hardSolved, b: hardTotal, c:'var(--clr-red)'    },
              ].map(s => (
                <div key={s.diff} style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                    <span style={{ fontSize:'0.85rem' }}>{t(s.ar, s.en)}</span>
                    <span style={{ fontSize:'0.85rem', color:s.c, fontWeight:700 }}>{s.a} / {s.b}</span>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width:`${s.b ? (s.a/s.b)*100 : 0}%`, background:s.c }} /></div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
