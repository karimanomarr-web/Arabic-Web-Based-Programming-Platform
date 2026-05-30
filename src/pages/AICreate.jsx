import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { aiAPI } from '../services/api'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
const FiBrand = ({ n, size = 14, color }) => (
  <i className={`fi fi-brands-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)

const LANG_META = {
  python:     { brand:'python',     color:'#3B82F6', label:'Python',     ext:'main.py' },
  javascript: { brand:'javascript', color:'#F59E0B', label:'JavaScript', ext:'index.js' },
  html:       { brand:'html5',      color:'#F97316', label:'HTML/CSS/JS',ext:'index.html' },
  cpp:        { icon:'code',        color:'#8B5CF6', label:'C++',        ext:'main.cpp' },
  java:       { brand:'java',       color:'#EF4444', label:'Java',       ext:'Main.java' },
}

const EXAMPLES = [
  { ar:'ألعاب الثعبان بـ Python مع واجهة نصية', en:'Snake game in Python with text UI', lang:'python' },
  { ar:'آلة حاسبة علمية بـ JavaScript',           en:'Scientific calculator in JavaScript', lang:'javascript' },
  { ar:'قائمة مهام Todo App بـ HTML CSS JS',       en:'Todo App with HTML CSS JS',           lang:'html' },
  { ar:'خوارزمية فرز سريع بـ C++',                 en:'Quick Sort algorithm in C++',          lang:'cpp' },
  { ar:'نظام تسجيل مستخدمين بـ Python + SQLite',   en:'User registration with Python + SQLite', lang:'python' },
  { ar:'لعبة أحجية الأرقام بـ Python',              en:'Number Guessing game in Python',       lang:'python' },
  { ar:'برنامج حساب الفواتير بـ Java',              en:'Invoice calculator in Java',            lang:'java' },
  { ar:'صفحة هبوط عربية احترافية',                  en:'Professional Arabic Landing Page',     lang:'html' },
]

const THINKING = {
  ar:['جارٍ التفكير...','أكتب الكود...','أضيف تعليقات عربية...','أراجع الكود...','اللمسات الأخيرة...'],
  en:['Thinking...','Writing code...','Adding Arabic comments...','Reviewing...','Final touches...']
}

function LangIcon({ id, size = 13 }) {
  const m = LANG_META[id]
  if (!m) return null
  return m.brand
    ? <FiBrand n={m.brand} size={size} color={m.color}/>
    : <Fi n={m.icon} size={size} color={m.color}/>
}

export default function AICreate() {
  const { t, lang } = useLang()
  const { isLoggedIn } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [prompt, setPrompt]       = useState('')
  const [selLang, setSelLang]     = useState('python')
  const [loading, setLoading]     = useState(false)
  const [thinking, setThinking]   = useState('')
  const [generated, setGenerated] = useState(null)
  const promptRef = useRef(null)
  const thinkTimer = useRef(null)

  useEffect(() => {
    document.title = t('إنشاء مشروع بالذكاء الاصطناعي – كود عربي','AI Create – Arab Code')
    promptRef.current?.focus()
  }, [t])

  useEffect(() => {
    if (loading) {
      const msgs = THINKING[lang] || THINKING.en
      let i = 0; setThinking(msgs[0])
      thinkTimer.current = setInterval(() => { i=(i+1)%msgs.length; setThinking(msgs[i]) }, 1800)
    } else { clearInterval(thinkTimer.current); setThinking('') }
    return () => clearInterval(thinkTimer.current)
  }, [loading, lang])

  const handleGenerate = async () => {
    if (!prompt.trim()) { toast(t('اكتب وصفاً أولاً','Describe your project first'), 'warning'); promptRef.current?.focus(); return }
    setLoading(true); setGenerated(null)
    try {
      const { data } = await aiAPI.generate(prompt, selLang)
      setGenerated({ code: data.code, lang: selLang, prompt, tokens: data.tokens })
      toast(t('تم إنشاء الكود بنجاح!','Code generated!'), 'success')
    } catch (err) {
      const msg = err.response?.data?.message || t('خطأ في الاتصال بـ AI','AI connection error')
      toast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const openInEditor = () => {
    if (!generated) return
    sessionStorage.setItem('ai_generated_code', generated.code)
    sessionStorage.setItem('ai_generated_lang', generated.lang)
    sessionStorage.setItem('ai_generated_prompt', generated.prompt || '')
    navigate('/editor')
    toast(t('تم فتح الكود في المحرر!','Code opened in editor!'), 'success')
  }

  return (
    <main style={{ minHeight:'100vh', paddingTop:'var(--nav-height)', background:'var(--clr-bg)', position:'relative', overflow:'hidden' }}>
      <div className="orb" style={{ width:600, height:600, top:-200, insetInlineEnd:-150, background:'var(--clr-primary)', opacity:0.08 }} />
      <div className="orb" style={{ width:500, height:500, bottom:-100, insetInlineStart:-100, background:'var(--clr-purple)', opacity:0.07, animationDelay:'-5s' }} />

      <div className="container" style={{ position:'relative', zIndex:1, paddingTop:60, paddingBottom:80 }}>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:56 }}>
          <div style={{ width:72, height:72, borderRadius:'var(--r-lg)', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px', boxShadow:'0 8px 32px rgba(212,175,55,0.35)' }}>
            <Fi n="robot" size={32} color="#0C0A08"/>
          </div>
          <h1 style={{ fontSize:'clamp(2rem,5vw,3.5rem)', fontWeight:900, marginBottom:16, lineHeight:1.2 }}>
            {t('أنشئ مشروعك بـ ','Build Your Project with ')}
            <span className="text-gradient">{t('الذكاء الاصطناعي','AI')}</span>
          </h1>
          <p style={{ color:'var(--clr-text-secondary)', fontSize:'1.05rem', maxWidth:540, margin:'0 auto', lineHeight:1.8 }}>
            {t('صف مشروعك بالعربية أو الإنجليزية، وسيكتب الذكاء الاصطناعي الكود الكامل في ثوانٍ.','Describe your project in Arabic or English, and AI will write the full code in seconds.')}
          </p>
          <div style={{ display:'inline-flex', alignItems:'center', gap:6, marginTop:12, padding:'5px 14px', background:'var(--clr-primary-dim)', border:'1px solid rgba(212,175,55,0.3)', borderRadius:'var(--r-full)', fontSize:'0.8rem', color:'var(--clr-primary)' }}>
            <Fi n="bolt" size={12} color="var(--clr-primary)"/>
            {t('مدعوم بالذكاء الاصطناعي','Powered by AI')}
          </div>
        </div>

        {/* Main Card */}
        <div className="card" style={{ maxWidth:820, margin:'0 auto', padding:40, border:'1px solid var(--clr-border-glow)', boxShadow:'var(--shadow-lg), var(--shadow-glow)' }}>
          {/* Lang Select */}
          <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
            {Object.entries(LANG_META).map(([id, m]) => (
              <button key={id} onClick={() => setSelLang(id)}
                style={{ display:'flex', alignItems:'center', gap:7, padding:'8px 16px', borderRadius:'var(--r-full)', border:`1.5px solid ${selLang===id?'var(--clr-primary)':'var(--clr-border)'}`, background: selLang===id?'var(--clr-primary-dim)':'var(--clr-surface)', color: selLang===id?'var(--clr-primary)':'var(--clr-text-secondary)', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', transition:'all var(--t-normal)', fontFamily:'inherit' }}>
                <LangIcon id={id} size={13}/>
                {m.label}
              </button>
            ))}
          </div>

          {/* Prompt */}
          <div style={{ position:'relative', marginBottom:20 }}>
            <textarea
              ref={promptRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={e => { if ((e.ctrlKey||e.metaKey) && e.key==='Enter') handleGenerate() }}
              placeholder={t('صف مشروعك... مثال: "أنشئ لعبة ثعبان بـ Python مع تتبع أعلى درجة"','Describe your project... e.g. "Create a Snake game in Python with high score tracking"')}
              style={{ width:'100%', minHeight:140, background:'var(--clr-surface)', border:'1.5px solid var(--clr-border)', borderRadius:'var(--r-md)', color:'var(--clr-text-primary)', fontSize:'1rem', padding:'16px 20px', resize:'vertical', outline:'none', fontFamily:'inherit', lineHeight:1.7, transition:'border-color var(--t-normal)', boxSizing:'border-box' }}
              onFocus={e => e.target.style.borderColor='var(--clr-primary)'}
              onBlur={e => e.target.style.borderColor='var(--clr-border)'}
            />
            <div style={{ position:'absolute', bottom:12, insetInlineEnd:14, fontSize:'0.72rem', color:'var(--clr-text-muted)', pointerEvents:'none' }}>Ctrl+Enter</div>
          </div>

          <button className="btn btn-primary btn-lg" onClick={handleGenerate} disabled={loading}
            style={{ width:'100%', justifyContent:'center', fontWeight:800, opacity: loading ? 0.9 : 1, display:'flex', alignItems:'center', gap:8 }}>
            {loading ? (
              <>
                <Fi n="spinner" size={15} style={{ animation:'spin 1s linear infinite' }}/>
                {thinking}
              </>
            ) : (
              <>
                <Fi n="robot" size={15} color="#fff"/>
                {t('أنشئ الكود بالذكاء الاصطناعي','Generate with AI')}
              </>
            )}
          </button>
        </div>

        {/* Generated Output */}
        {generated && (
          <div className="card" style={{ maxWidth:820, margin:'32px auto 0', border:'1px solid var(--clr-border-glow)', animation:'fadeInUp 0.4s ease' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, padding:'16px 24px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-surface)', borderRadius:'var(--r-md) var(--r-md) 0 0', flexWrap:'wrap' }}>
              <div style={{ display:'flex', gap:6 }}>
                {['#FF5F57','#FEBC2E','#28C840'].map(c => <div key={c} style={{ width:12,height:12,borderRadius:'50%',background:c }} />)}
              </div>
              <span style={{ flex:1, fontFamily:'var(--font-code)', fontSize:'0.82rem', color:'var(--clr-text-secondary)', textAlign:'center' }}>
                {LANG_META[generated.lang]?.ext}
                {generated.tokens && <span style={{ color:'var(--clr-text-muted)', marginInlineStart:8 }}>({generated.tokens} tokens)</span>}
              </span>
              <div style={{ display:'flex', gap:8 }}>
                <button className="btn btn-ghost btn-sm" style={{ display:'flex', alignItems:'center', gap:5 }}
                  onClick={() => { navigator.clipboard.writeText(generated.code); toast(t('تم النسخ!','Copied!'), 'success') }}>
                  <Fi n="copy" size={12}/> {t('نسخ','Copy')}
                </button>
                <button className="btn btn-primary btn-sm" style={{ display:'flex', alignItems:'center', gap:5 }} onClick={openInEditor}>
                  <Fi n="keyboard" size={12}/> {t('فتح في المحرر','Open in Editor')}
                </button>
              </div>
            </div>
            <div style={{ maxHeight:520, overflowY:'auto', background:'#08060A' }}>
              <pre style={{ margin:0, padding:28, fontFamily:'var(--font-code)', fontSize:'0.88rem', lineHeight:1.75, color:'#c5d0e6', direction:'ltr', textAlign:'left', whiteSpace:'pre-wrap', wordBreak:'break-word' }}>
                {generated.code}
              </pre>
            </div>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 24px', borderTop:'1px solid var(--clr-border)', background:'var(--clr-surface)', borderRadius:'0 0 var(--r-md) var(--r-md)', flexWrap:'wrap', gap:12 }}>
              <span style={{ fontSize:'0.82rem', color:'var(--clr-text-muted)', display:'flex', alignItems:'center', gap:6 }}>
                <Fi n="check-circle" solid size={13} color="#80FFB5"/>
                {generated.code.split('\n').length} {t('سطر','lines')}
              </span>
              <button className="btn btn-outline btn-sm" style={{ display:'flex', alignItems:'center', gap:5 }} onClick={handleGenerate}>
                <Fi n="rotate-right" size={12}/> {t('إعادة الإنشاء','Regenerate')}
              </button>
            </div>
          </div>
        )}

        {/* Examples */}
        {!generated && !loading && (
          <div style={{ maxWidth:820, margin:'48px auto 0' }}>
            <h3 style={{ textAlign:'center', marginBottom:24, fontSize:'1.05rem', color:'var(--clr-text-secondary)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              <Fi n="lightbulb" size={16} color="var(--clr-accent)"/>
              {t('جرّب هذه الأمثلة:','Try these examples:')}
            </h3>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12 }}>
              {EXAMPLES.map((ex,i) => (
                <button key={i} onClick={() => { setPrompt(t(ex.ar, ex.en)); setSelLang(ex.lang) }} className="card"
                  style={{ padding:'14px 18px', textAlign:'start', cursor:'pointer', border:'1px solid var(--clr-border)', background:'var(--clr-card)', display:'flex', alignItems:'center', gap:12, transition:'all var(--t-slow)', fontFamily:'inherit', color:'var(--clr-text-secondary)', fontSize:'0.88rem', lineHeight:1.5 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--clr-border-glow)'; e.currentTarget.style.transform='translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--clr-border)'; e.currentTarget.style.transform='' }}>
                  <div style={{ width:36, height:36, borderRadius:'var(--r-sm)', background:'var(--clr-primary-dim)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <LangIcon id={ex.lang} size={16}/>
                  </div>
                  <span>{t(ex.ar, ex.en)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
