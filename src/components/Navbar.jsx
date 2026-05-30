import { useState, useEffect, useRef, useCallback } from 'react'
import Notifications from './Notifications'
import { notificationsAPI } from '../services/api'
const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', ...s }} />
)
import { NavLink, useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'

export default function Navbar() {
  const { lang, toggle, t } = useLang()
  const { user, isLoggedIn, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen,  setNotifOpen]  = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const userMenuRef = useRef(null)
  const notifRef    = useRef(null)

  // Fetch unread notification count on login
  useEffect(() => {
    if (!isLoggedIn) { setUnreadCount(0); return }
    notificationsAPI.count()
      .then(({ data }) => setUnreadCount(data.count || 0))
      .catch(() => {})
  }, [isLoggedIn])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e) => { if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    setUserMenuOpen(false)
    toast(t('تم تسجيل الخروج', 'Logged out'), 'info')
    navigate('/')
  }

  const links = [
    { to:'/',           ar:'الرئيسية',  en:'Home' },
    { to:'/editor',     ar:'المحرر',    en:'Editor' },
    { to:'/dashboard',  ar:'مشاريعي',   en:'Projects' },
    { to:'/community',  ar:'المجتمع',   en:'Community' },
    { to:'/challenges', ar:'التحديات',   en:'Challenges' },
  ]

  const avatarLetter = user?.displayName?.[0] || user?.username?.[0] || '؟'

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`} role="navigation">
      <div className="nav-inner">
        {/* Logo */}
        <NavLink to="/" className="nav-logo">
          <div className="logo-icon" style={{display:'flex',alignItems:'center',justifyContent:'center'}}><Fi n="keyboard" size={16}/></div>
          <span className="logo-text"><span>كود</span> عربي</span>
        </NavLink>

        {/* Desktop Links */}
        <ul style={{ display:'flex', alignItems:'center', gap:2, listStyle:'none', marginInlineStart:16 }}>
          {links.map(l => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.to==='/'} className={({isActive}) => `nav-link${isActive?' active':''}`} onClick={() => setMobileOpen(false)} style={{display:'flex',alignItems:'center',gap:5}}>
                {t(l.ar, l.en)}
                {l.enterprise && <span style={{fontSize:'0.6rem',padding:'1px 6px',background:'rgba(245,158,11,0.15)',color:'#F59E0B',border:'1px solid rgba(245,158,11,0.35)',borderRadius:'var(--r-full)',fontWeight:700,lineHeight:1.6}}>PRO</span>}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="nav-spacer" />

        {/* Actions */}
        <div className="nav-actions">
          {/* AI Create */}
          <NavLink to="/ai-create" style={({isActive}) => ({
            display:'inline-flex', alignItems:'center', gap:6, padding:'7px 16px',
            background: isActive ? 'var(--grad-primary)' : 'rgba(212,175,55,0.08)',
            border: isActive ? 'none' : '1px solid rgba(212,175,55,0.25)',
            borderRadius:'var(--r-full)',
            fontSize:'0.82rem', fontWeight:700,
            color: isActive ? '#0C0A08' : 'var(--clr-primary)',
            transition:'all 0.25s ease', textDecoration:'none',
            boxShadow: isActive ? '0 4px 20px rgba(212,175,55,0.35)' : 'none',
          })}>
            <Fi n="robot" size={14}/> {t('إنشاء بـ AI','AI Create')}
          </NavLink>

          {/* Lang Toggle */}
          <button className="btn-lang" onClick={toggle} aria-label="تبديل اللغة">
            {lang==='ar' ? 'EN' : 'عربي'}
          </button>

          {/* Notifications */}
          {isLoggedIn && (
            <div style={{ position: 'relative' }} ref={notifRef}>
              <button
                className="notif-btn"
                aria-label="الإشعارات"
                onClick={() => setNotifOpen(o => !o)}
                style={{ position: 'relative' }}
              >
                <Fi n="bell" size={17}/>
                <span className="notif-dot" />
                {unreadCount > 0 && <span style={{
                  position: 'absolute',
                  top: -4,
                  insetInlineEnd: -4,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 'var(--r-full)',
                  background: 'var(--clr-primary)',
                  color: '#0C0A08',
                  fontSize: '0.6rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  lineHeight: 1,
                  padding: '0 3px',
                  boxShadow: '0 0 0 2px var(--clr-bg)',
                  pointerEvents: 'none',
                }}>{unreadCount}</span>}
              </button>
              <Notifications open={notifOpen} onClose={() => setNotifOpen(false)} onCountChange={setUnreadCount} />
            </div>
          )}

          {/* Auth */}
          {isLoggedIn ? (
            <div style={{ position:'relative' }} ref={userMenuRef}>
              <button onClick={() => setUserMenuOpen(o => !o)}
                style={{ display:'flex', alignItems:'center', gap:8, padding:'5px 12px 5px 5px', background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-full)', cursor:'pointer', transition:'all var(--t-normal)', fontFamily:'inherit' }}
                onMouseEnter={e => e.currentTarget.style.borderColor='var(--clr-border-glow)'}
                onMouseLeave={e => { if (!userMenuOpen) e.currentTarget.style.borderColor='var(--clr-border)' }}>
                <div style={{ width:30, height:30, borderRadius:'50%', background:'var(--grad-primary)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.8rem', fontWeight:700, color:'#0C0A08' }}>{avatarLetter}</div>
                <span style={{ fontSize:'0.85rem', fontWeight:600, maxWidth:100, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.displayName || user?.username}</span>
                <span style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', transform: userMenuOpen ? 'rotate(180deg)' : 'none', transition:'transform 0.2s' }}>▾</span>
              </button>

              {userMenuOpen && (
                <div style={{ position:'absolute', top:'calc(100% + 8px)', insetInlineEnd:0, minWidth:200, background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-md)', boxShadow:'var(--shadow-lg)', zIndex:999, animation:'fadeInUp 0.2s ease', overflow:'hidden' }}>
                  <div style={{ padding:'12px 16px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-surface)' }}>
                    <div style={{ fontWeight:700, fontSize:'0.9rem' }}>{user?.displayName}</div>
                    <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-code)' }}>@{user?.username}</div>
                    <div style={{ display:'flex', gap:6, marginTop:8 }}>
                      <span style={{ fontSize:'0.72rem', padding:'2px 8px', background:'var(--clr-primary-dim)', color:'var(--clr-primary)', borderRadius:'var(--r-full)', fontWeight:700 }}>
                        {user?.points} {t('نقطة','pts')}
                      </span>
                      <span style={{ fontSize:'0.72rem', padding:'2px 8px', background:'rgba(168,151,200,0.12)', color:'var(--clr-purple)', borderRadius:'var(--r-full)', fontWeight:700 }}>
                        {t('مستوى','Lv')} {user?.level}
                      </span>
                    </div>
                  </div>
                  {[
                    { to:'/profile',    fi:'user',     ar:'ملفي الشخصي', en:'My Profile' },
                    { to:'/dashboard', fi:'folder',   ar:'مشاريعي',      en:'My Projects' },
                    { to:'/settings',  fi:'settings', ar:'الإعدادات',    en:'Settings' },
                    { to:'/editor',    fi:'keyboard', ar:'المحرر',       en:'Editor' },
                    { to:'/ai-create', fi:'robot',    ar:'إنشاء بـ AI',  en:'AI Create' },
                  ].map(item => (
                    <NavLink key={item.to} to={item.to} onClick={() => setUserMenuOpen(false)}
                      style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 16px', color:'var(--clr-text-secondary)', fontSize:'0.88rem', transition:'all var(--t-normal)', textDecoration:'none' }}
                      onMouseEnter={e => { e.currentTarget.style.background='var(--clr-surface)'; e.currentTarget.style.color='var(--clr-primary)' }}
                      onMouseLeave={e => { e.currentTarget.style.background=''; e.currentTarget.style.color='var(--clr-text-secondary)' }}>
                      <Fi n={item.fi} size={13}/> {t(item.ar, item.en)}
                    </NavLink>
                  ))}
                  <div style={{ borderTop:'1px solid var(--clr-border)' }}>
                    <button onClick={handleLogout}
                      style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 16px', background:'none', border:'none', color:'var(--clr-red)', fontSize:'0.88rem', cursor:'pointer', fontFamily:'inherit', transition:'all var(--t-normal)' }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,76,76,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background=''}>
                      <Fi n="exit" size={13}/> {t('تسجيل الخروج','Sign Out')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display:'flex', gap:8 }}>
              <NavLink to="/login"    className="btn btn-ghost btn-sm">{t('دخول','Sign In')}</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">{t('إنشاء حساب','Sign Up')}</NavLink>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button onClick={() => setMobileOpen(o => !o)} aria-label="القائمة"
          style={{ display:'none', width:36, height:36, background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', alignItems:'center', justifyContent:'center', fontSize:'1.1rem', color:'var(--clr-text-primary)', cursor:'pointer' }}
          className="mobile-menu-btn">
          <Fi n={mobileOpen ? 'cross-small' : 'menu-burger'} size={18}/>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', padding:12, display:'flex', flexDirection:'column', gap:4 }}>
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to==='/'} className={({isActive}) => `nav-link${isActive?' active':''}`} onClick={() => setMobileOpen(false)}>
              {t(l.ar, l.en)}
            </NavLink>
          ))}
          {!isLoggedIn && <>
            <NavLink to="/login"    className="btn btn-ghost btn-sm" onClick={() => setMobileOpen(false)} style={{ justifyContent:'center' }}>{t('دخول','Sign In')}</NavLink>
            <NavLink to="/register" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)} style={{ justifyContent:'center' }}>{t('إنشاء حساب','Sign Up')}</NavLink>
          </>}
          {isLoggedIn && <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ justifyContent:'center', color:'var(--clr-red)' }}>{t('تسجيل الخروج','Sign Out')}</button>}
        </div>
      )}
    </nav>
  )
}
