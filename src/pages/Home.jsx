import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { projectsAPI, configAPI } from '../services/api'

// Flaticon Uicons helpers
const Fi = ({ n, solid, size = 16, color, style: s, className = '' }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n} ${className}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 16, color, style: s }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)

const LANGS = [
  { label:'Python',     brand:'python',     color:'#3B82F6' },
  { label:'JavaScript', brand:'javascript', color:'#F59E0B' },
  { label:'HTML/CSS',   brand:'html5',      color:'#F97316' },
  { label:'Java',       brand:'java',       color:'#EF4444' },
  { label:'C++',        icon:'code',        color:'#8B5CF6' },
  { label:'TypeScript', brand:'typescript', color:'#2563EB' },
  { label:'PHP',        brand:'php',        color:'#7C3AED' },
  { label:'Swift',      brand:'swift',      color:'#F97316' },
  { label:'Go',         brand:'golang',     color:'#06B6D4' },
  { label:'Rust',       icon:'terminal',    color:'#92400E' },
  { label:'Ruby',       icon:'gem',         color:'#DC2626' },
  { label:'Dart',       icon:'code',        color:'#0891B2' },
]

const FEATURES = [
  { icon:'keyboard', color:'rgba(144,70,255,0.15)', iconColor:'#C2A0FD', titleAr:'محرر ذكي متقدم', titleEn:'Smart Advanced Editor', descAr:'محرر كود احترافي بتمييز صياغي وإكمال تلقائي لأكثر من ٣٠ لغة برمجية.', descEn:'Professional editor with syntax highlighting & autocomplete for 30+ languages.',
    tags:[
      { label:'Python', brand:'python', color:'#3B82F6' },
      { label:'JS',     brand:'javascript', color:'#F59E0B' },
      { label:'C++',    icon:'code', color:'#8B5CF6' },
      { label:'Java',   brand:'java', color:'#EF4444' },
    ]
  },
  { icon:'globe', color:'rgba(240,223,160,0.1)', iconColor:'#F0DFA0', titleAr:'مجتمع عربي حيّ', titleEn:'Vibrant Arab Community', descAr:'شارك مشاريعك وتعلم من آلاف المطورين العرب يومياً.', descEn:'Share projects and learn from thousands of Arab developers daily.' },
  { icon:'trophy', color:'rgba(245,158,11,0.12)', iconColor:'#F59E0B', titleAr:'تحديات برمجية يومية', titleEn:'Daily Coding Challenges', descAr:'أكثر من ٥٠٠٠ تحدي مجاني بمستويات متعددة. اكسب نقاطاً وتصدّر الترتيب.', descEn:'5,000+ free challenges across levels. Earn points & lead the board.' },
  { icon:'handshake', color:'rgba(128,255,181,0.1)', iconColor:'#80FFB5', titleAr:'تعاون فوري', titleEn:'Real-time Collaboration', descAr:'اعمل مع فريقك على نفس الكود في الوقت الفعلي.', descEn:'Work with your team on the same code in real time.' },
  { icon:'robot', color:'rgba(255,128,181,0.1)', iconColor:'#FF80B5', titleAr:'مساعد ذكاء اصطناعي', titleEn:'AI Assistant', descAr:'مساعد برمجي بالذكاء الاصطناعي يشرح الأخطاء باللغة العربية.', descEn:'AI coding assistant that explains errors in Arabic.' },
  { icon:'rocket', color:'rgba(144,70,255,0.12)', iconColor:'#C2A0FD', titleAr:'نشر فوري', titleEn:'Instant Deploy', descAr:'انشر مشاريعك بنقرة واحدة واحصل على رابط عام.', descEn:'Deploy with one click and get a public URL instantly.' },
]


const STATS_META = [
  { key:'users',      labelAr:'مبرمج عربي',    labelEn:'Arab Developers', icon:'users'  },
  { key:'projects',   labelAr:'مشروع مشترك',   labelEn:'Shared Projects', icon:'folder' },
  { key:'languages',  labelAr:'لغة برمجية',     labelEn:'Languages',       icon:'code'   },
  { key:'challenges', labelAr:'تحدي برمجي',     labelEn:'Coding Challenges',icon:'trophy'},
]

const LANG_ICON = {
  python:     { brand:'python',     color:'#3B82F6' },
  javascript: { brand:'javascript', color:'#F59E0B' },
  html:       { brand:'html5',      color:'#F97316' },
  cpp:        { fi:'code',          color:'#8B5CF6' },
  java:       { brand:'java',       color:'#EF4444' },
}

export default function Home() {
  const { t } = useLang()
  const scrollRef = useRef(null)
  const [trending,   setTrending]   = useState([])
  const [statsData,  setStatsData]  = useState({})

  useEffect(() => {
    document.title = t('كود عربي – بيئة البرمجة العربية الأولى', 'Arab Code – The First Arabic Online IDE')
  }, [t])

  useEffect(() => {
    projectsAPI.list({ limit: 6, page: 1 })
      .then(({ data }) => setTrending(data.projects || []))
      .catch(() => {})
    configAPI.stats()
      .then(({ data }) => setStatsData(data.stats || {}))
      .catch(() => {})
  }, [])

  return (
    <main>
      {/* ── Hero ── */}
      <section style={{ minHeight:'100vh', display:'flex', alignItems:'center', position:'relative', overflow:'hidden', paddingTop:'var(--nav-height)' }}>
        <div style={{ position:'absolute', inset:0, background:'var(--grad-hero)' }} />
        <div className="orb" style={{ width:500,height:500,top:-100,insetInlineEnd:-150,background:'var(--clr-primary)' }} />
        <div className="orb" style={{ width:400,height:400,bottom:-100,insetInlineStart:-100,background:'var(--clr-purple)',animationDelay:'-4s' }} />
        <div className="orb" style={{ width:300,height:300,top:'50%',left:'40%',background:'var(--clr-accent)',animationDelay:'-8s' }} />

        <div className="container" style={{ position:'relative', zIndex:1, width:'100%', padding:'80px 24px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>
            {/* Text */}
            <div>
              <div className="animate-fadeInDown" style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'8px 18px', background:'var(--clr-primary-dim)', border:'1px solid var(--clr-border-glow)', borderRadius:'var(--r-full)', color:'var(--clr-primary)', fontSize:'0.88rem', fontWeight:600, marginBottom:24 }}>
                <Fi n="rocket" size={14} color="var(--clr-primary)"/>
                {t('منصة البرمجة العربية #١','#1 Arabic Coding Platform')}
              </div>

              <h1 className="animate-fadeInUp" style={{ fontSize:'clamp(2.5rem,6vw,4.2rem)', fontWeight:900, lineHeight:1.15, marginBottom:24 }}>
                <span>{t('اكتب. ', 'Write. ')}</span>
                <span style={{ display:'block', background:'var(--grad-primary)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>
                  {t('شارك. ابتكر.','Share. Innovate.')}
                </span>
              </h1>

              <p className="animate-fadeInUp delay-2" style={{ fontSize:'1.1rem', color:'var(--clr-text-secondary)', maxWidth:500, lineHeight:1.9, marginBottom:40 }}>
                {t('بيئة برمجة احترافية متكاملة عبر الإنترنت، مصممة خصيصاً للمبرمجين العرب. دعم لأكثر من ٣٠ لغة برمجية، مجتمع نشط، وتحديات يومية.','A complete professional online IDE built for Arab developers. 30+ languages, an active community, and daily challenges to grow your skills.')}
              </p>

              <div className="animate-fadeInUp delay-3" style={{ display:'flex', gap:16, flexWrap:'wrap', marginBottom:40 }}>
                <Link to="/editor" className="btn btn-primary btn-lg" style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <Fi n="keyboard" size={15} color="#fff"/>
                  {t('ابدأ مجاناً','Start for Free')}
                </Link>
                <Link to="/community" className="btn btn-outline btn-lg">{t('استكشف المشاريع','Explore Projects')}</Link>
              </div>

              <div className="animate-fadeInUp delay-4" style={{ display:'flex', alignItems:'center', gap:16 }}>
                <div style={{ display:'flex', flexDirection:'row-reverse' }}>
                  {['أ','م','س','ف'].map((l,i) => (
                    <div key={i} className="avatar-placeholder" style={{ width:34,height:34,fontSize:'0.75rem',background:`linear-gradient(135deg,${['#D4AF37,#9A7C1E','#C9857D,#D4AF37','#A897C8,#D4AF37','#82BF8A,#D4AF37'][i]})`,border:'2px solid var(--clr-surface)',marginInlineStart: i===0?0:-10 }}>{l}</div>
                  ))}
                </div>
                <p style={{ fontSize:'0.88rem', color:'var(--clr-text-secondary)' }}>
                  {t('انضم إلى ','Join ')}<strong style={{ color:'var(--clr-primary)' }}>{t('+٥٠،٠٠٠','50,000+')}</strong>{t(' مبرمج عربي',' Arab developers')}
                </p>
              </div>
            </div>

            {/* Code Window */}
            <div className="animate-float" style={{ position:'relative' }}>
              <div style={{ position:'absolute', top:-20, insetInlineStart:-30, background:'var(--clr-card)', border:'1px solid var(--clr-border-glow)', borderRadius:'var(--r-md)', padding:'10px 14px', display:'flex', alignItems:'center', gap:8, fontSize:'0.82rem', fontWeight:600, boxShadow:'var(--shadow-md)', zIndex:1 }}>
                <Fi n="check-circle" solid size={15} color="#80FFB5"/>
                {t('تم التنفيذ بنجاح','Executed successfully')}
              </div>

              <div style={{ background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-lg)', overflow:'hidden', boxShadow:'var(--shadow-lg), var(--shadow-glow)' }}>
                <div style={{ background:'var(--clr-surface)', padding:'12px 16px', display:'flex', alignItems:'center', gap:8, borderBottom:'1px solid var(--clr-border)' }}>
                  {['#FF5F57','#FEBC2E','#28C840'].map(c => <div key={c} style={{ width:12,height:12,borderRadius:'50%',background:c }} />)}
                  <span style={{ flex:1, textAlign:'center', fontFamily:'var(--font-code)', fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>main.py — كود عربي</span>
                </div>
                <div style={{ padding:24, fontFamily:'var(--font-code)', fontSize:'0.84rem', lineHeight:1.8, minHeight:280, direction:'ltr', textAlign:'left', background:'#08060A' }}>
                  <span className="c-comment"># حساب سلسلة فيبوناتشي</span><br/>
                  <span className="c-keyword">def</span> <span className="c-function"> fibonacci</span><span className="c-operator">(</span><span className="c-var">n</span><span className="c-operator">):</span><br/>
                  &nbsp;&nbsp;<span className="c-var">a</span><span className="c-operator">, </span><span className="c-var">b</span> <span className="c-operator">= </span><span className="c-number">0</span><span className="c-operator">, </span><span className="c-number">1</span><br/>
                  &nbsp;&nbsp;<span className="c-keyword">while</span> <span className="c-var">a</span> <span className="c-operator">&lt; </span><span className="c-var">n</span><span className="c-operator">:</span><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;<span className="c-function">print</span><span className="c-operator">(</span><span className="c-var">a</span><span className="c-operator">, end=</span><span className="c-string">' '</span><span className="c-operator">)</span><br/>
                  &nbsp;&nbsp;&nbsp;&nbsp;<span className="c-var">a</span><span className="c-operator">, </span><span className="c-var">b</span> <span className="c-operator">= </span><span className="c-var">b</span><span className="c-operator">, </span><span className="c-var">a</span><span className="c-operator">+</span><span className="c-var">b</span><br/><br/>
                  <span className="c-function">fibonacci</span><span className="c-operator">(</span><span className="c-number">100</span><span className="c-operator">)</span><br/><br/>
                  <span className="c-output">▶ 0 1 1 2 3 5 8 13 21 34 55 89</span>
                </div>
              </div>

              <div style={{ position:'absolute', bottom:-20, insetInlineEnd:-30, background:'var(--clr-card)', border:'1px solid var(--clr-border-glow)', borderRadius:'var(--r-md)', padding:'10px 14px', display:'flex', alignItems:'center', gap:8, fontSize:'0.82rem', fontWeight:600, boxShadow:'var(--shadow-md)' }}>
                <Fi n="fire" size={14} color="#F59E0B"/>
                {t('+١٢٠ مشروع اليوم','+120 projects today')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Language Ticker ── */}
      <div style={{ padding:'16px 0', overflow:'hidden', background:'var(--clr-card)', borderTop:'1px solid var(--clr-border)', borderBottom:'1px solid var(--clr-border)' }}>
        <div style={{ display:'flex', gap:16, animation:'tickerScroll 28s linear infinite', width:'max-content' }}>
          {[...LANGS,...LANGS].map((l,i) => (
            <span key={i} style={{ display:'flex', alignItems:'center', gap:7, padding:'7px 16px', background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-full)', fontSize:'0.82rem', fontWeight:600, color:'var(--clr-text-secondary)', whiteSpace:'nowrap', fontFamily:'var(--font-code)' }}>
              {l.brand
                ? <FiBrand n={l.brand} size={13} color={l.color}/>
                : <Fi n={l.icon} size={13} color={l.color}/>
              }
              {l.label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Stats ── */}
      <div style={{ background:'var(--clr-card)', borderBottom:'1px solid var(--clr-border)', padding:'48px 0' }}>
        <div className="container">
          <div className="grid-4">
            {STATS_META.map((s,i) => (
              <div key={i} style={{ textAlign:'center' }}>
                <Fi n={s.icon} size={22} color="var(--clr-primary)" style={{ marginBottom:10, display:'block', margin:'0 auto 10px' }}/>
                <div style={{ fontSize:'2rem', fontWeight:800, background:'var(--grad-primary)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', lineHeight:1.2 }}>
                  {statsData[s.key] != null ? statsData[s.key].toLocaleString() : '—'}
                </div>
                <div style={{ fontSize:'0.88rem', color:'var(--clr-text-secondary)', marginTop:4 }}>{t(s.labelAr, s.labelEn)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Features ── */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div className="section-tag">
              <Fi n="magic-wand" size={14} color="var(--clr-primary)" style={{ marginInlineEnd:6 }}/>
              {t('المميزات','Features')}
            </div>
            <h2 className="section-title">{t('كل ما تحتاجه في مكان واحد','Everything You Need in One Place')}</h2>
            <p className="section-subtitle">{t('منصة متكاملة صُممت لتجربة برمجة عربية لا مثيل لها','A complete platform for an unmatched Arabic coding experience')}</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f,i) => (
              <div key={i} className="card" style={{ padding:32, textAlign:'center', cursor:'default' }}>
                <div style={{ width:72, height:72, borderRadius:'var(--r-lg)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 24px', background:f.color }}>
                  <Fi n={f.icon} size={28} color={f.iconColor}/>
                </div>
                <h3 style={{ marginBottom:12, fontSize:'1.15rem' }}>{t(f.titleAr, f.titleEn)}</h3>
                <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.9rem', lineHeight:1.8 }}>{t(f.descAr, f.descEn)}</p>
                {f.tags && f.tags.length > 0 && (
                  <div style={{ display:'flex', gap:8, justifyContent:'center', flexWrap:'wrap', marginTop:20 }}>
                    {f.tags.map(tag => (
                      <span key={tag.label} className="tag" style={{ display:'flex', alignItems:'center', gap:5 }}>
                        {tag.brand
                          ? <FiBrand n={tag.brand} size={11} color={tag.color}/>
                          : <Fi n={tag.icon} size={11} color={tag.color}/>
                        }
                        {tag.label}
                      </span>
                    ))}
                  </div>
                )}
                {f.badge && <span className="badge badge-accent" style={{ marginTop:16 }}>{t('قريباً','Coming Soon')}</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trending Projects ── */}
      <section style={{ padding:'80px 0', background:'var(--clr-surface)' }}>
        <div className="container">
          <div className="section-header">
            <div className="section-tag">
              <Fi n="fire" size={14} color="#F59E0B" style={{ marginInlineEnd:6 }}/>
              {t('الأكثر رواجاً','Trending')}
            </div>
            <h2 className="section-title">{t('مشاريع المجتمع','Community Projects')}</h2>
          </div>

          <div ref={scrollRef} style={{ display:'flex', gap:24, overflowX:'auto', paddingBottom:16, scrollSnapType:'x mandatory' }}>
            {trending.length === 0 ? (
              <div style={{ color:'var(--clr-text-muted)', padding:'40px 0', fontSize:'0.9rem' }}>
                {t('لا توجد مشاريع حتى الآن — كن أول من ينشر!','No projects yet — be the first to publish!')}
              </div>
            ) : trending.map((p,i) => {
              const lang = p.language || 'python'
              const meta = LANG_ICON[lang] || LANG_ICON.python
              const name = p.display_name || p.username || '؟'
              return (
                <div key={p.id || i} className="card" style={{ minWidth:280, flexShrink:0, padding:20, scrollSnapAlign:'start' }}>
                  {p.code && (
                    <div style={{ background:'#0a0c14', borderRadius:'var(--r-sm)', padding:16, fontFamily:'var(--font-code)', fontSize:'0.78rem', lineHeight:1.7, direction:'ltr', textAlign:'left', marginBottom:16, minHeight:80, overflow:'hidden', border:'1px solid var(--clr-border)' }}>
                      <pre style={{ margin:0, whiteSpace:'pre-wrap', wordBreak:'break-word', color:'#c5d0e6' }}>{
                        (() => {
                          const raw = p.code || ''
                          if (raw.startsWith('{"__kf1__"')) {
                            try {
                              const files = JSON.parse(raw).__kf1__
                              return files.map(f => `/* ${f.name} */\n${f.code}`).join('\n\n').slice(0, 300)
                            } catch {}
                          }
                          return raw.slice(0, 200)
                        })()
                      }</pre>
                    </div>
                  )}
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                    <div className="avatar-placeholder" style={{ width:32,height:32,fontSize:'0.8rem',background:'linear-gradient(135deg,#D4AF37,#9A7C1E)' }}>{name.charAt(0)}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:600, fontSize:'0.88rem' }}>{name}</div>
                      <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>
                        {p.created_at ? new Date(p.created_at).toLocaleDateString() : ''}
                      </div>
                    </div>
                    <span className="tag" style={{ display:'flex', alignItems:'center', gap:5 }}>
                      {meta.brand ? <FiBrand n={meta.brand} size={11} color={meta.color}/> : <Fi n={meta.fi} size={11} color={meta.color}/>}
                      {lang}
                    </span>
                  </div>
                  <h4 style={{ fontSize:'0.95rem', marginBottom:12 }}>{p.title_ar || p.title_en || t('مشروع','Project')}</h4>
                  <div style={{ display:'flex', gap:16, paddingTop:12, borderTop:'1px solid var(--clr-border)', fontSize:'0.82rem', color:'var(--clr-text-secondary)' }}>
                    <span style={{ display:'flex', alignItems:'center', gap:5 }}><Fi n="heart" size={12} color="#FF80B5"/> {p.likes || 0}</span>
                    <span style={{ display:'flex', alignItems:'center', gap:5 }}><Fi n="eye" size={12}/> {p.views || 0}</span>
                    <span style={{ display:'flex', alignItems:'center', gap:5 }}><Fi n="code-branch" size={12}/> {p.forks || 0}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div style={{ textAlign:'center', marginTop:40 }}>
            <Link to="/community" className="btn btn-outline btn-lg">{t('عرض جميع المشاريع','View All Projects')} →</Link>
          </div>
        </div>
      </section>

      {/* ── Challenges Preview ── */}
      <section className="section" style={{ background:'var(--clr-surface)' }}>
        <div className="container">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>
            <div>
              <div className="section-tag" style={{ marginBottom:16 }}>
                <Fi n="trophy" size={14} color="#F59E0B" style={{ marginInlineEnd:6 }}/>
                {t('التحديات','Challenges')}
              </div>
              <h2 className="section-title" style={{ textAlign:'start', marginBottom:16 }}>
                {t('طوّر مهاراتك ', 'Sharpen Your Skills ')}
                <span style={{ background:'var(--grad-primary)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>
                  {t('يومياً', 'Daily')}
                </span>
              </h2>
              <p style={{ color:'var(--clr-text-secondary)', marginBottom:32, lineHeight:1.8 }}>
                {t('أكثر من ٥٠٠٠ تحدي برمجي مجاناً بمستويات متعددة تغطي الخوارزميات، هياكل البيانات، وتطوير الويب.','Over 5,000 free coding challenges at multiple levels covering algorithms, data structures, and web development.')}
              </p>
              <Link to="/challenges" className="btn btn-accent btn-lg" style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
                <Fi n="bolt" size={14} color="#fff"/>
                {t('ابدأ التحديات الآن','Start Challenges Now')}
              </Link>
            </div>

            {/* Challenge cards preview — all clickable */}
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {[
                { titleAr:'مجموع المصفوفة',        titleEn:'Array Sum',              diff:'easy',   diffAr:'سهل',   diffEn:'Easy',   pts:30  },
                { titleAr:'إيجاد الأعداد الأولية', titleEn:'Find Prime Numbers',     diff:'medium', diffAr:'متوسط', diffEn:'Medium', pts:60  },
                { titleAr:'شجرة البحث الثنائية',   titleEn:'Binary Search Tree',     diff:'hard',   diffAr:'صعب',   diffEn:'Hard',   pts:120 },
              ].map((c,i) => (
                <Link to="/challenges" key={i} style={{ textDecoration:'none' }}>
                  <div className="card" style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 16px', cursor:'pointer', transition:'all 0.2s' }}
                    onMouseEnter={e => { e.currentTarget.style.transform='translateX(-3px)'; e.currentTarget.style.borderColor='var(--clr-border-glow)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.borderColor='var(--clr-border)' }}>
                    <div style={{ width:40, height:40, background: i===0?'rgba(128,255,181,0.1)':i===1?'rgba(245,158,11,0.1)':'rgba(255,128,181,0.1)', border:`1px solid ${i===0?'#80FFB5':i===1?'#F59E0B':'#FF80B5'}30`, borderRadius:'var(--r-sm)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'var(--font-code)', fontSize:'0.78rem', fontWeight:700, color: i===0?'#80FFB5':i===1?'#F59E0B':'#FF80B5', flexShrink:0 }}>
                      {String(i+1).padStart(2,'0')}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, marginBottom:5 }}>{t(c.titleAr, c.titleEn)}</div>
                      <span className={`badge badge-${c.diff}`}>{t(c.diffAr, c.diffEn)}</span>
                    </div>
                    <div style={{ textAlign:'center', flexShrink:0 }}>
                      <div style={{ fontSize:'0.9rem', fontWeight:800, color:'#F59E0B' }}>+{c.pts}</div>
                      <div style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)' }}>{t('نقطة','pts')}</div>
                    </div>
                    <Fi n="angle-right" size={15} color="var(--clr-primary)"/>
                  </div>
                </Link>
              ))}
              <Link to="/challenges" style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'10px', fontSize:'0.82rem', color:'var(--clr-primary)', textDecoration:'none', fontWeight:600 }}>
                {t('عرض جميع التحديات','View all challenges')} →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding:'96px 0', textAlign:'center', position:'relative', overflow:'hidden' }}>
        <div className="orb" style={{ width:600,height:600,top:-200,left:'50%',transform:'translateX(-50%)',background:'var(--clr-purple)',opacity:0.1 }} />
        <div className="container" style={{ position:'relative', zIndex:1 }}>
          <div className="section-tag" style={{ justifyContent:'center', marginBottom:16 }}>
            <Fi n="confetti" size={16} color="var(--clr-primary)" style={{ marginInlineEnd:6 }}/>
            {t('انضم الآن','Join Now')}
          </div>
          <h2 style={{ fontSize:'clamp(2rem,4vw,3rem)', fontWeight:800, marginBottom:16 }}>
            {t('انضم إلى مجتمع ','Join the ')}
            <span className="text-gradient">{t('المبرمجين العرب','Arab Coding Community')}</span>
            {t(' اليوم',' Today')}
          </h2>
          <p style={{ color:'var(--clr-text-secondary)', marginBottom:40, fontSize:'1.05rem' }}>{t('ابدأ رحلتك البرمجية مجاناً. لا يلزم بطاقة ائتمان.','Start your coding journey for free. No credit card required.')}</p>
          <div style={{ display:'flex', justifyContent:'center', gap:16, flexWrap:'wrap' }}>
            <Link to="/editor" className="btn btn-primary btn-lg" style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
              <Fi n="keyboard" size={15} color="#fff"/>
              {t('ابدأ البرمجة الآن','Start Coding Now')}
            </Link>
            <Link to="/community" className="btn btn-ghost btn-lg">{t('استكشف المجتمع','Explore Community')}</Link>
          </div>
        </div>
      </section>
    </main>
  )
}
