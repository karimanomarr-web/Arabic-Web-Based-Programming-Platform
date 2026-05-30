import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { configAPI } from '../services/api'
const Fi = ({ n, solid, size = 14, color }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'


const STRENGTH_COLORS = ['', 'var(--clr-red)', 'var(--clr-accent)', 'var(--clr-green)', 'var(--clr-primary)']
const STRENGTH_LABELS_AR = ['', 'ضعيف جداً', 'ضعيف', 'جيد', 'قوي']
const STRENGTH_LABELS_EN = ['', 'Very weak', 'Weak', 'Good', 'Strong']

const passwordStrength = (p) => {
  let score = 0
  if (p.length >= 8) score++
  if (/[A-Z]/.test(p)) score++
  if (/[0-9]/.test(p)) score++
  if (/[^A-Za-z0-9]/.test(p)) score++
  return score
}

export default function Register() {
  const { t, lang } = useLang()
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ email:'', username:'', displayName:'', password:'', confirmPassword:'', country:'' })
  const [loading,   setLoading]   = useState(false)
  const [showPass,  setShowPass]  = useState(false)
  const [errors,    setErrors]    = useState({})
  const [countries, setCountries] = useState([])

  useEffect(() => {
    configAPI.countries()
      .then(({ data }) => {
        const list = data.countries || []
        setCountries(list)
        if (!form.country && list.length) setForm(f => ({ ...f, country: list[0].ar }))
      })
      .catch(() => {})
  }, [])

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setErrors(p => ({ ...p, [e.target.name]: '' }))
  }

  const validate = () => {
    const e = {}
    if (!form.email) e.email = t('البريد مطلوب','Email required')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = t('بريد غير صالح','Invalid email')
    if (!form.username || form.username.length < 3) e.username = t('اسم المستخدم ٣ أحرف على الأقل','Min 3 characters')
    if (!/^[a-zA-Z0-9_]+$/.test(form.username)) e.username = t('أحرف إنجليزية وأرقام وشرطة سفلية فقط','Letters, numbers, _ only')
    if (form.password.length < 8) e.password = t('٨ أحرف على الأقل','Min 8 characters')
    if (form.password !== form.confirmPassword) e.confirmPassword = t('كلمتا المرور غير متطابقتين','Passwords do not match')
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      await register({ email:form.email, username:form.username, displayName:form.displayName||form.username, password:form.password })
      toast(t('مرحباً بك في كود عربي!','Welcome to Arab Code!'), 'success', 4000)
      navigate('/')
    } catch (err) {
      const msg = err.response?.data?.message || t('خطأ في التسجيل','Registration error')
      setErrors({ server: msg })
    } finally {
      setLoading(false)
    }
  }

  const strength = passwordStrength(form.password)

  return (
    <main style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'calc(var(--nav-height) + 40px) 20px 60px', background:'var(--clr-bg)', position:'relative', overflow:'hidden' }}>
      <div className="orb" style={{ width:500, height:500, top:-150, insetInlineStart:-100, background:'var(--clr-purple)', opacity:0.08 }} />
      <div className="orb" style={{ width:400, height:400, bottom:-100, insetInlineEnd:-80, background:'var(--clr-primary)', opacity:0.07 }} />

      <div className="card" style={{ width:'100%', maxWidth:480, padding:40, position:'relative', zIndex:1, border:'1px solid var(--clr-border-glow)', boxShadow:'var(--shadow-lg), var(--shadow-glow)', animation:'fadeInUp 0.4s ease' }}>
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <Link to="/" className="nav-logo" style={{ justifyContent:'center', textDecoration:'none', marginBottom:16, display:'flex' }}>
            <div className="logo-icon" style={{display:'flex',alignItems:'center',justifyContent:'center'}}><Fi n="keyboard" size={16}/></div>
            <span className="logo-text"><span>كود</span> عربي</span>
          </Link>
          <h1 style={{ fontSize:'1.6rem', fontWeight:800, marginBottom:8 }}>{t('إنشاء حساب جديد','Create Account')}</h1>
          <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.9rem' }}>
            {t('لديك حساب بالفعل؟ ','Already have an account? ')}
            <Link to="/login" style={{ color:'var(--clr-primary)', fontWeight:600 }}>{t('تسجيل الدخول','Sign In')}</Link>
          </p>
        </div>

        {errors.server && (
          <div style={{ padding:'12px 16px', background:'rgba(255,76,76,0.12)', border:'1px solid rgba(255,76,76,0.3)', borderRadius:'var(--r-sm)', color:'#FF6B6B', fontSize:'0.88rem', marginBottom:20, textAlign:'center' }}>
            <Fi n="cross-circle" solid size={14} color="#FF6B6B"/> {errors.server}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {/* Email */}
          <div>
            <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('البريد الإلكتروني *','Email *')}</label>
            <input className={`input${errors.email?' error':''}`} type="email" name="email" value={form.email} onChange={handleChange} placeholder="example@gmail.com" dir="ltr" autoComplete="email" />
            {errors.email && <p style={{ color:'var(--clr-red)', fontSize:'0.75rem', marginTop:4 }}><Fi n="warning" size={11}/> {errors.email}</p>}
          </div>

          {/* Display Name + Username */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <div>
              <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('الاسم الكامل','Full Name')}</label>
              <input className="input" name="displayName" value={form.displayName} onChange={handleChange} placeholder={t('أحمد الرشيدي','Ahmed Ali')} />
            </div>
            <div>
              <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('اسم المستخدم *','Username *')}</label>
              <input className={`input${errors.username?' error':''}`} name="username" value={form.username} onChange={handleChange} placeholder="ahmed_dev" dir="ltr" autoComplete="username" />
              {errors.username && <p style={{ color:'var(--clr-red)', fontSize:'0.72rem', marginTop:4 }}><Fi n="warning" size={11}/> {errors.username}</p>}
            </div>
          </div>

          {/* Country */}
          <div>
            <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('الدولة','Country')}</label>
            <select className="input" name="country" value={form.country} onChange={handleChange}>
              {countries.map(c => <option key={c.code} value={c.ar}>{c.emoji} {c.ar}</option>)}
            </select>
          </div>

          {/* Password */}
          <div>
            <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('كلمة المرور *','Password *')}</label>
            <div style={{ position:'relative' }}>
              <input className={`input${errors.password?' error':''}`} type={showPass?'text':'password'} name="password" value={form.password} onChange={handleChange} placeholder="••••••••" dir="ltr" autoComplete="new-password" style={{ paddingInlineEnd:44 }} />
              <button type="button" onClick={() => setShowPass(s => !s)} style={{ position:'absolute', top:'50%', insetInlineEnd:12, transform:'translateY(-50%)', background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', fontSize:'1rem' }}>
                <Fi n={showPass ? 'eye-crossed' : 'eye'} size={15}/>
              </button>
            </div>
            {form.password && (
              <div style={{ marginTop:8 }}>
                <div style={{ display:'flex', gap:4, marginBottom:4 }}>
                  {[1,2,3,4].map(i => (
                    <div key={i} style={{ flex:1, height:4, borderRadius:2, background: strength >= i ? STRENGTH_COLORS[strength] : 'var(--clr-border)', transition:'background 0.3s' }} />
                  ))}
                </div>
                <p style={{ fontSize:'0.72rem', color: STRENGTH_COLORS[strength] }}>{lang==='ar' ? STRENGTH_LABELS_AR[strength] : STRENGTH_LABELS_EN[strength]}</p>
              </div>
            )}
            {errors.password && <p style={{ color:'var(--clr-red)', fontSize:'0.75rem', marginTop:4 }}><Fi n="warning" size={11}/> {errors.password}</p>}
          </div>

          {/* Confirm */}
          <div>
            <label style={{ display:'block', marginBottom:6, fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{t('تأكيد كلمة المرور *','Confirm Password *')}</label>
            <input className={`input${errors.confirmPassword?' error':''}`} type={showPass?'text':'password'} name="confirmPassword" value={form.confirmPassword} onChange={handleChange} placeholder="••••••••" dir="ltr" autoComplete="new-password" />
            {form.confirmPassword && form.confirmPassword === form.password && (
              <p style={{ color:'var(--clr-green)', fontSize:'0.75rem', marginTop:4 }}>✓ {t('كلمتا المرور متطابقتان','Passwords match')}</p>
            )}
            {errors.confirmPassword && <p style={{ color:'var(--clr-red)', fontSize:'0.75rem', marginTop:4 }}><Fi n="warning" size={11}/> {errors.confirmPassword}</p>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width:'100%', justifyContent:'center', fontSize:'1rem', fontWeight:700, padding:'12px', marginTop:4 }}>
            {loading ? (<><Fi n="spinner" size={14} style={{animation:'spin 1s linear infinite'}}/> {t('جارٍ الإنشاء...','Creating...')}</>) : <><Fi n="rocket" size={14}/> {t('إنشاء الحساب','Create Account')}</>}
          </button>
        </form>
      </div>
    </main>
  )
}
