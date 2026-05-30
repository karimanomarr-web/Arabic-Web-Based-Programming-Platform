import { useState } from 'react'
const Fi = ({ n, solid, size = 14, color }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center' }} />
)
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

export default function Login() {
  const { t } = useLang()
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm]       = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [error, setError]     = useState('')

  const handleChange = e => { setForm(p => ({ ...p, [e.target.name]: e.target.value })); setError('') }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) return setError(t('أدخل البريد وكلمة المرور', 'Enter email and password'))
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast(t('مرحباً بعودتك!', 'Welcome back!'), 'success')
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || t('بيانات غير صحيحة', 'Invalid credentials'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', paddingTop:'var(--nav-height)', background:'var(--clr-bg)', position:'relative', overflow:'hidden', padding:'calc(var(--nav-height) + 40px) 20px 60px' }}>
      <div className="orb" style={{ width:500, height:500, top:-150, insetInlineEnd:-100, background:'var(--clr-primary)', opacity:0.08 }} />
      <div className="orb" style={{ width:400, height:400, bottom:-100, insetInlineStart:-80, background:'var(--clr-purple)', opacity:0.07 }} />

      <div className="card" style={{ width:'100%', maxWidth:440, padding:40, position:'relative', zIndex:1, border:'1px solid var(--clr-border-glow)', boxShadow:'var(--shadow-lg), var(--shadow-glow)', animation:'fadeInUp 0.4s ease' }}>
        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:36 }}>
          <Link to="/" className="nav-logo" style={{ justifyContent:'center', textDecoration:'none', marginBottom:20, display:'flex' }}>
            <div className="logo-icon" style={{display:'flex',alignItems:'center',justifyContent:'center'}}><Fi n="keyboard" size={16}/></div>
            <span className="logo-text"><span>كود</span> عربي</span>
          </Link>
          <h1 style={{ fontSize:'1.6rem', fontWeight:800, marginBottom:8 }}>{t('تسجيل الدخول', 'Sign In')}</h1>
          <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.9rem' }}>
            {t('ليس لديك حساب؟ ', "Don't have an account? ")}
            <Link to="/register" style={{ color:'var(--clr-primary)', fontWeight:600 }}>{t('إنشاء حساب', 'Sign Up')}</Link>
          </p>
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding:'12px 16px', background:'rgba(255,76,76,0.12)', border:'1px solid rgba(255,76,76,0.3)', borderRadius:'var(--r-sm)', color:'#FF6B6B', fontSize:'0.88rem', marginBottom:20, textAlign:'center' }}>
            <Fi n="cross-circle" solid size={14} color="#FF6B6B"/> {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div>
            <label style={{ display:'block', marginBottom:8, fontSize:'0.88rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>
              {t('البريد الإلكتروني', 'Email')}
            </label>
            <input
              className="input"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder={t('example@gmail.com', 'example@gmail.com')}
              dir="ltr"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label style={{ display:'block', marginBottom:8, fontSize:'0.88rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>
              {t('كلمة المرور', 'Password')}
            </label>
            <div style={{ position:'relative' }}>
              <input
                className="input"
                type={showPass ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                dir="ltr"
                autoComplete="current-password"
                required
                style={{ paddingInlineEnd:44 }}
              />
              <button type="button" onClick={() => setShowPass(s => !s)}
                style={{ position:'absolute', top:'50%', insetInlineEnd:12, transform:'translateY(-50%)', background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer', fontSize:'1rem' }}>
                <Fi n={showPass ? 'eye-crossed' : 'eye'} size={15}/>
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}
            style={{ width:'100%', justifyContent:'center', fontSize:'1rem', fontWeight:700, padding:'12px', marginTop:4 }}>
            {loading ? (
              <><Fi n="spinner" size={14} style={{animation:'spin 1s linear infinite'}}/> {t('جارٍ تسجيل الدخول...', 'Signing in...')}</>
            ) : (
              t('تسجيل الدخول', 'Sign In')
            )}
          </button>
        </form>

        {/* Demo accounts */}
        <div style={{ marginTop:28, padding:16, background:'var(--clr-surface)', borderRadius:'var(--r-sm)', border:'1px solid var(--clr-border)' }}>
          <p style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)', marginBottom:10, fontWeight:600 }}>
            {t('حسابات تجريبية:','Demo accounts:')}
          </p>
          {[
            { role: t('مستخدم','User'), email:'user@kodarabi.com', pass:'12345678' },
            { role: t('مشرف','Admin'),  email:'admin@kodarabi.com', pass:'admin1234' },
          ].map(d => (
            <button key={d.email} type="button" onClick={() => setForm({ email:d.email, password:d.pass })}
              style={{ display:'block', width:'100%', padding:'6px 10px', background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', marginBottom:6, textAlign:'start', cursor:'pointer', fontFamily:'var(--font-code)', fontSize:'0.75rem', color:'var(--clr-text-secondary)', transition:'all var(--t-normal)' }}>
              <span style={{ color:'var(--clr-primary)', fontWeight:700 }}>{d.role}:</span> {d.email}
            </button>
          ))}
        </div>

        <p style={{ textAlign:'center', marginTop:20, fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>
          {t('بالمتابعة توافق على ', 'By continuing you agree to our ')}
          <a href="#" style={{ color:'var(--clr-primary)' }}>{t('الشروط','Terms')}</a>
          {t(' و',' and ')}
          <a href="#" style={{ color:'var(--clr-primary)' }}>{t('الخصوصية','Privacy')}</a>
        </p>
      </div>
    </main>
  )
}
