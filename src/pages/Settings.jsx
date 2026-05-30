import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from '../context/LangContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { usersAPI, authAPI, configAPI } from '../services/api'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i
    className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
    style={{ fontSize: size, color, lineHeight: 1, display: 'inline-flex', alignItems: 'center', flexShrink: 0, ...s }}
  />
)

const TABS = [
  { id: 'profile',     fiIcon: 'user',          ar: 'الملف الشخصي', en: 'Profile' },
  { id: 'security',    fiIcon: 'lock',           ar: 'الأمان',        en: 'Security' },
  { id: 'preferences', fiIcon: 'settings-sliders', ar: 'التفضيلات',  en: 'Preferences' },
]


/* ── Input field wrapper ──────────────────────── */
function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      {label && (
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--clr-text-secondary)', marginBottom: 6 }}>
          {label}
        </label>
      )}
      {children}
      {hint && <p style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)', marginTop: 5 }}>{hint}</p>}
    </div>
  )
}

/* ── Toggle switch ────────────────────────────── */
function Toggle({ checked, onChange, label, sub }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid var(--clr-border)' }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{label}</div>
        {sub && <div style={{ fontSize: '0.78rem', color: 'var(--clr-text-muted)', marginTop: 2 }}>{sub}</div>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        style={{
          width: 44,
          height: 24,
          borderRadius: 12,
          border: 'none',
          cursor: 'pointer',
          background: checked ? 'var(--clr-primary)' : 'var(--clr-border)',
          position: 'relative',
          transition: 'background 0.2s',
          flexShrink: 0,
        }}
        aria-checked={checked}
        role="switch"
      >
        <span style={{
          position: 'absolute',
          top: 3,
          insetInlineStart: checked ? 23 : 3,
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: '#fff',
          transition: 'inset-inline-start 0.2s',
          display: 'block',
        }} />
      </button>
    </div>
  )
}

/* ── Section card ─────────────────────────────── */
function SectionCard({ title, icon, children, style: s }) {
  return (
    <div className="card" style={{ padding: 28, marginBottom: 24, ...s }}>
      {title && (
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', fontWeight: 700, marginBottom: 24 }}>
          <Fi n={icon} size={16} color="var(--clr-primary)" />
          {title}
        </h3>
      )}
      {children}
    </div>
  )
}

/* ── Delete confirmation modal ────────────────── */
function DeleteModal({ t, onConfirm, onCancel, loading }) {
  const [confirmText, setConfirmText] = useState('')
  const MAGIC = t('احذف حسابي', 'delete my account')

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
    }}
      onClick={onCancel}
    >
      <div
        className="card"
        style={{ maxWidth: 420, width: '100%', padding: 32, textAlign: 'center' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{
          width: 60, height: 60, borderRadius: '50%',
          background: 'rgba(239,68,68,0.12)',
          border: '1px solid rgba(239,68,68,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <Fi n="trash" size={24} color="#EF4444" />
        </div>

        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 10 }}>
          {t('حذف الحساب نهائياً', 'Delete Account Permanently')}
        </h3>
        <p style={{ color: 'var(--clr-text-secondary)', fontSize: '0.88rem', lineHeight: 1.7, marginBottom: 20 }}>
          {t(
            'هذا الإجراء لا يمكن التراجع عنه. ستُفقد جميع بياناتك ومشاريعك وتقدمك بشكل دائم.',
            'This action cannot be undone. All your data, projects and progress will be permanently lost.',
          )}
        </p>

        <p style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)', marginBottom: 8, textAlign: 'start' }}>
          {t(`اكتب " ${MAGIC} " للتأكيد:`, `Type "${MAGIC}" to confirm:`)}
        </p>
        <input
          className="input"
          value={confirmText}
          onChange={e => setConfirmText(e.target.value)}
          placeholder={MAGIC}
          style={{ marginBottom: 20, direction: 'ltr', textAlign: 'start' }}
        />

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={onCancel}
            disabled={loading}
          >
            {t('إلغاء', 'Cancel')}
          </button>
          <button
            className="btn"
            style={{
              flex: 1,
              background: confirmText === MAGIC ? '#EF4444' : 'var(--clr-surface)',
              color: confirmText === MAGIC ? '#fff' : 'var(--clr-text-muted)',
              cursor: confirmText === MAGIC ? 'pointer' : 'not-allowed',
              border: '1px solid rgba(239,68,68,0.4)',
            }}
            onClick={() => confirmText === MAGIC && onConfirm()}
            disabled={confirmText !== MAGIC || loading}
          >
            {loading
              ? <><span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />{' '}{t('جارٍ الحذف…', 'Deleting…')}</>
              : t('احذف الحساب', 'Delete Account')
            }
          </button>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   Main Settings page
   ════════════════════════════════════════════════ */
export default function Settings() {
  const { t, lang, toggle: toggleLang } = useLang()
  const { user, updateUser, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [activeTab,  setActiveTab]  = useState('profile')
  const [countries,  setCountries]  = useState([])

  useEffect(() => {
    configAPI.countries()
      .then(({ data }) => setCountries(data.countries || []))
      .catch(() => {})
  }, [])

  /* ── Profile state ── */
  const [displayName, setDisplayName] = useState(user?.display_name || user?.displayName || '')
  const [bio,         setBio]         = useState(user?.bio          || '')
  const [country,     setCountry]     = useState(user?.country      || '')
  const [profileSaving, setProfileSaving] = useState(false)

  /* ── Security state ── */
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd,     setNewPwd]     = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew,     setShowNew]     = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [pwdSaving, setPwdSaving] = useState(false)

  /* ── Preferences state ── */
  const [notifChallenges, setNotifChallenges] = useState(true)
  const [notifProjects,   setNotifProjects]   = useState(true)
  const [notifFollowers,  setNotifFollowers]  = useState(true)
  const [notifNewsletter, setNotifNewsletter] = useState(false)
  const [notifEmail,      setNotifEmail]      = useState(true)

  /* ── Delete modal ── */
  const [showDelete, setShowDelete] = useState(false)
  const [deleting,   setDeleting]   = useState(false)

  /* ── Sync from user context on mount ── */
  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || user.displayName || '')
      setBio(user.bio || '')
      setCountry(user.country || '')
    }
  }, [user])

  useEffect(() => {
    document.title = t('إعدادات الحساب – كود عربي', 'Account Settings – Arab Code')
  }, [t])

  /* ── Handlers ── */
  async function handleProfileSave(e) {
    e.preventDefault()
    if (!displayName.trim()) {
      toast(t('الاسم المعروض مطلوب', 'Display name is required'), 'error')
      return
    }
    setProfileSaving(true)
    try {
      const { data } = await usersAPI.updateMe({ displayName: displayName.trim(), bio: bio.trim(), country })
      updateUser(data.user ?? { display_name: displayName.trim(), bio: bio.trim(), country })
      toast(t('تم حفظ الملف الشخصي بنجاح!', 'Profile saved successfully!'), 'success')
    } catch (err) {
      toast(err?.response?.data?.message || t('حدث خطأ أثناء الحفظ', 'Error saving profile'), 'error')
    } finally {
      setProfileSaving(false)
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault()
    if (!currentPwd || !newPwd || !confirmPwd) {
      toast(t('يرجى ملء جميع الحقول', 'Please fill in all fields'), 'error')
      return
    }
    if (newPwd.length < 8) {
      toast(t('كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'Password must be at least 8 characters'), 'error')
      return
    }
    if (newPwd !== confirmPwd) {
      toast(t('كلمتا المرور غير متطابقتين', 'Passwords do not match'), 'error')
      return
    }
    setPwdSaving(true)
    try {
      await usersAPI.updateMe({ currentPassword: currentPwd, newPassword: newPwd })
      toast(t('تم تغيير كلمة المرور بنجاح!', 'Password changed successfully!'), 'success')
      setCurrentPwd('')
      setNewPwd('')
      setConfirmPwd('')
    } catch (err) {
      toast(err?.response?.data?.message || t('كلمة المرور الحالية غير صحيحة', 'Current password is incorrect'), 'error')
    } finally {
      setPwdSaving(false)
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true)
    try {
      await authAPI.logout()
      toast(t('تم حذف الحساب', 'Account deleted'), 'success')
      localStorage.removeItem('accessToken')
      navigate('/')
      window.location.reload()
    } catch {
      toast(t('تم إلغاء تسجيل الدخول', 'Logged out'), 'info')
      localStorage.removeItem('accessToken')
      navigate('/')
      window.location.reload()
    } finally {
      setDeleting(false)
      setShowDelete(false)
    }
  }

  /* ── Password strength ── */
  function pwdStrength(pwd) {
    if (!pwd) return null
    let score = 0
    if (pwd.length >= 8)  score++
    if (pwd.length >= 12) score++
    if (/[A-Z]/.test(pwd)) score++
    if (/[0-9]/.test(pwd)) score++
    if (/[^A-Za-z0-9]/.test(pwd)) score++
    if (score <= 1) return { label: t('ضعيف', 'Weak'),     color: '#EF4444', pct: 25 }
    if (score <= 2) return { label: t('متوسط', 'Fair'),    color: '#F59E0B', pct: 50 }
    if (score <= 3) return { label: t('جيد', 'Good'),      color: '#3B82F6', pct: 75 }
    return             { label: t('قوي', 'Strong'),        color: '#80FFB5', pct: 100 }
  }
  const strength = pwdStrength(newPwd)

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
  }

  return (
    <>
      {showDelete && (
        <DeleteModal
          t={t}
          onConfirm={handleDeleteAccount}
          onCancel={() => setShowDelete(false)}
          loading={deleting}
        />
      )}

      <main style={{ paddingTop: 'var(--nav-height)', minHeight: '100vh', background: 'var(--clr-bg)' }}>
        <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>

          {/* ── Page header ── */}
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Fi n="settings" size={22} color="var(--clr-primary)" />
              {t('إعدادات الحساب', 'Account Settings')}
            </h1>
            <p style={{ color: 'var(--clr-text-muted)', fontSize: '0.9rem' }}>
              {t('إدارة معلوماتك الشخصية وأمانك وتفضيلاتك', 'Manage your personal info, security and preferences')}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 32, alignItems: 'start' }}>

            {/* ── Sidebar tabs ── */}
            <nav style={{ position: 'sticky', top: 'calc(var(--nav-height) + 24px)' }}>
              <div className="card" style={{ padding: 8 }}>
                {TABS.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '11px 14px',
                      borderRadius: 'var(--r-sm)',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.88rem',
                      fontWeight: activeTab === tab.id ? 700 : 500,
                      background: activeTab === tab.id ? 'rgba(144,70,255,0.12)' : 'transparent',
                      color: activeTab === tab.id ? 'var(--clr-primary)' : 'var(--clr-text-secondary)',
                      transition: 'all 0.15s',
                      textAlign: 'start',
                      marginBottom: 2,
                    }}
                  >
                    <Fi n={tab.fiIcon} size={14} color={activeTab === tab.id ? 'var(--clr-primary)' : 'var(--clr-text-muted)'} />
                    {t(tab.ar, tab.en)}
                    {activeTab === tab.id && (
                      <span style={{ marginInlineStart: 'auto', width: 6, height: 6, borderRadius: '50%', background: 'var(--clr-primary)' }} />
                    )}
                  </button>
                ))}
              </div>
            </nav>

            {/* ── Main content ── */}
            <div style={{ minWidth: 0 }}>

              {/* ══ PROFILE TAB ══════════════════════════════ */}
              {activeTab === 'profile' && (
                <form onSubmit={handleProfileSave}>
                  {/* Avatar preview */}
                  <SectionCard title={t('الصورة الشخصية', 'Profile Picture')} icon="image-portrait">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                      <div style={{
                        width: 72, height: 72, borderRadius: '50%',
                        background: 'var(--grad-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.8rem', fontWeight: 800, color: '#0C0A08',
                        border: '3px solid var(--clr-border)',
                        flexShrink: 0,
                      }}>
                        {(displayName || user?.username || '؟').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>
                          {displayName || user?.username || t('مستخدم', 'User')}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                          @{user?.username || ''}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)', marginTop: 4 }}>
                          {t('الصورة الرمزية تتولد تلقائياً من الحرف الأول', 'Avatar is auto-generated from your first letter')}
                        </div>
                      </div>
                    </div>
                  </SectionCard>

                  {/* Basic info */}
                  <SectionCard title={t('المعلومات الأساسية', 'Basic Information')} icon="user-pen">
                    <Field
                      label={t('الاسم المعروض', 'Display Name')}
                      hint={t('هذا الاسم سيظهر للآخرين في كل أنحاء المنصة', 'This name will appear to others across the platform')}
                    >
                      <input
                        className="input"
                        style={inputStyle}
                        value={displayName}
                        onChange={e => setDisplayName(e.target.value)}
                        placeholder={t('اسمك المعروض', 'Your display name')}
                        maxLength={50}
                      />
                    </Field>

                    <Field
                      label={t('النبذة التعريفية', 'Bio')}
                      hint={t('أخبر الآخرين عن نفسك وشغفك بالبرمجة', 'Tell others about yourself and your passion for coding')}
                    >
                      <textarea
                        className="input"
                        style={{ ...inputStyle, minHeight: 90, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }}
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        placeholder={t('مطور ومتحمس للمصدر المفتوح…', 'Developer and open source enthusiast…')}
                        maxLength={300}
                      />
                      <p style={{ fontSize: '0.72rem', color: 'var(--clr-text-muted)', textAlign: 'end', marginTop: 3 }}>
                        {bio.length} / 300
                      </p>
                    </Field>

                    <Field label={t('الدولة', 'Country')}>
                      <select
                        className="input"
                        style={{ ...inputStyle, cursor: 'pointer' }}
                        value={country}
                        onChange={e => setCountry(e.target.value)}
                      >
                        <option value="">{t('— اختر دولتك —', '— Select your country —')}</option>
                        {countries.map(c => (
                          <option key={c.code} value={c.code}>{c.emoji} {t(c.ar, c.en)}</option>
                        ))}
                      </select>
                    </Field>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setDisplayName(user?.display_name || user?.displayName || '')
                          setBio(user?.bio || '')
                          setCountry(user?.country || '')
                        }}
                      >
                        {t('إلغاء', 'Cancel')}
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={profileSaving} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {profileSaving ? (
                          <>
                            <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
                            {t('جارٍ الحفظ…', 'Saving…')}
                          </>
                        ) : (
                          <><Fi n="check" size={13} />{t('حفظ التغييرات', 'Save Changes')}</>
                        )}
                      </button>
                    </div>
                  </SectionCard>
                </form>
              )}

              {/* ══ SECURITY TAB ═════════════════════════════ */}
              {activeTab === 'security' && (
                <>
                  <form onSubmit={handlePasswordSave}>
                    <SectionCard title={t('تغيير كلمة المرور', 'Change Password')} icon="lock">
                      <Field label={t('كلمة المرور الحالية', 'Current Password')}>
                        <div style={{ position: 'relative' }}>
                          <input
                            className="input"
                            style={{ ...inputStyle, paddingInlineEnd: 40 }}
                            type={showCurrent ? 'text' : 'password'}
                            value={currentPwd}
                            onChange={e => setCurrentPwd(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="current-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrent(v => !v)}
                            style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--clr-text-muted)', padding: 0 }}
                          >
                            <Fi n={showCurrent ? 'eye-crossed' : 'eye'} size={15} />
                          </button>
                        </div>
                      </Field>

                      <Field label={t('كلمة المرور الجديدة', 'New Password')}>
                        <div style={{ position: 'relative' }}>
                          <input
                            className="input"
                            style={{ ...inputStyle, paddingInlineEnd: 40 }}
                            type={showNew ? 'text' : 'password'}
                            value={newPwd}
                            onChange={e => setNewPwd(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="new-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNew(v => !v)}
                            style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--clr-text-muted)', padding: 0 }}
                          >
                            <Fi n={showNew ? 'eye-crossed' : 'eye'} size={15} />
                          </button>
                        </div>
                        {strength && (
                          <div style={{ marginTop: 8 }}>
                            <div style={{ height: 4, borderRadius: 4, background: 'var(--clr-border)', overflow: 'hidden' }}>
                              <div style={{ width: `${strength.pct}%`, height: '100%', background: strength.color, transition: 'width 0.3s, background 0.3s', borderRadius: 4 }} />
                            </div>
                            <span style={{ fontSize: '0.75rem', color: strength.color, marginTop: 4, display: 'inline-block', fontWeight: 600 }}>
                              {strength.label}
                            </span>
                          </div>
                        )}
                      </Field>

                      <Field label={t('تأكيد كلمة المرور الجديدة', 'Confirm New Password')}>
                        <div style={{ position: 'relative' }}>
                          <input
                            className="input"
                            style={{
                              ...inputStyle,
                              paddingInlineEnd: 40,
                              borderColor: confirmPwd && newPwd && confirmPwd !== newPwd ? '#EF4444' : undefined,
                            }}
                            type={showConfirm ? 'text' : 'password'}
                            value={confirmPwd}
                            onChange={e => setConfirmPwd(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="new-password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm(v => !v)}
                            style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--clr-text-muted)', padding: 0 }}
                          >
                            <Fi n={showConfirm ? 'eye-crossed' : 'eye'} size={15} />
                          </button>
                        </div>
                        {confirmPwd && newPwd && confirmPwd !== newPwd && (
                          <p style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: 4 }}>
                            {t('كلمتا المرور غير متطابقتين', 'Passwords do not match')}
                          </p>
                        )}
                      </Field>

                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn btn-primary" disabled={pwdSaving} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          {pwdSaving ? (
                            <>
                              <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
                              {t('جارٍ التغيير…', 'Updating…')}
                            </>
                          ) : (
                            <><Fi n="lock" size={13} />{t('تحديث كلمة المرور', 'Update Password')}</>
                          )}
                        </button>
                      </div>
                    </SectionCard>
                  </form>

                  {/* Danger zone */}
                  <div className="card" style={{ padding: 28, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.04)' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1rem', fontWeight: 700, marginBottom: 8, color: '#EF4444' }}>
                      <Fi n="shield-exclamation" size={16} color="#EF4444" />
                      {t('منطقة الخطر', 'Danger Zone')}
                    </h3>
                    <p style={{ color: 'var(--clr-text-secondary)', fontSize: '0.87rem', lineHeight: 1.7, marginBottom: 20 }}>
                      {t(
                        'حذف الحساب إجراء دائم ولا يمكن التراجع عنه. ستُفقد جميع بياناتك ومشاريعك وإنجازاتك بشكل نهائي.',
                        'Deleting your account is permanent and cannot be undone. All your data, projects and achievements will be permanently lost.',
                      )}
                    </p>
                    <button
                      type="button"
                      className="btn"
                      style={{ background: 'transparent', border: '1px solid #EF4444', color: '#EF4444', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                      onClick={() => setShowDelete(true)}
                    >
                      <Fi n="trash" size={13} color="#EF4444" />
                      {t('حذف الحساب نهائياً', 'Delete Account Permanently')}
                    </button>
                  </div>
                </>
              )}

              {/* ══ PREFERENCES TAB ══════════════════════════ */}
              {activeTab === 'preferences' && (
                <>
                  {/* Language */}
                  <SectionCard title={t('لغة الواجهة', 'Interface Language')} icon="language">
                    <div style={{ display: 'flex', gap: 12 }}>
                      {[
                        { code: 'ar', label: 'العربية', flag: '🇸🇦', sub: 'Arabic' },
                        { code: 'en', label: 'English', flag: '🇺🇸', sub: 'الإنجليزية' },
                      ].map(opt => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => { if (lang !== opt.code) toggleLang() }}
                          style={{
                            flex: 1,
                            padding: '16px 12px',
                            borderRadius: 'var(--r-md)',
                            border: `2px solid ${lang === opt.code ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                            background: lang === opt.code ? 'rgba(144,70,255,0.1)' : 'var(--clr-surface)',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s',
                          }}
                        >
                          <div style={{ fontSize: '1.6rem', marginBottom: 6 }}>{opt.flag}</div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: lang === opt.code ? 'var(--clr-primary)' : 'var(--clr-text)' }}>{opt.label}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)', marginTop: 2 }}>{opt.sub}</div>
                          {lang === opt.code && (
                            <div style={{ marginTop: 8 }}>
                              <span style={{ fontSize: '0.72rem', background: 'var(--clr-primary)', color: '#fff', padding: '2px 8px', borderRadius: 20 }}>
                                {t('محدد', 'Selected')}
                              </span>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </SectionCard>

                  {/* Notifications */}
                  <SectionCard title={t('إشعارات التطبيق', 'App Notifications')} icon="bell">
                    <Toggle
                      checked={notifChallenges}
                      onChange={v => { setNotifChallenges(v); toast(t(v ? 'تم تفعيل إشعارات التحديات' : 'تم إيقاف إشعارات التحديات', v ? 'Challenge notifications enabled' : 'Challenge notifications disabled'), 'info') }}
                      label={t('تحديات جديدة', 'New Challenges')}
                      sub={t('احصل على إشعار عند إضافة تحديات جديدة', 'Get notified when new challenges are added')}
                    />
                    <Toggle
                      checked={notifProjects}
                      onChange={v => { setNotifProjects(v); toast(t(v ? 'تم تفعيل إشعارات المشاريع' : 'تم إيقاف إشعارات المشاريع', v ? 'Project notifications enabled' : 'Project notifications disabled'), 'info') }}
                      label={t('تفاعلات المشاريع', 'Project Interactions')}
                      sub={t('إعجابات وتعليقات على مشاريعك', 'Likes and comments on your projects')}
                    />
                    <Toggle
                      checked={notifFollowers}
                      onChange={v => { setNotifFollowers(v); toast(t(v ? 'تم تفعيل إشعارات المتابعين' : 'تم إيقاف إشعارات المتابعين', v ? 'Follower notifications enabled' : 'Follower notifications disabled'), 'info') }}
                      label={t('متابعون جدد', 'New Followers')}
                      sub={t('احصل على إشعار عند متابعة شخص لحسابك', 'Get notified when someone follows you')}
                    />
                    <Toggle
                      checked={notifEmail}
                      onChange={v => { setNotifEmail(v); toast(t(v ? 'تم تفعيل إشعارات البريد' : 'تم إيقاف إشعارات البريد', v ? 'Email notifications enabled' : 'Email notifications disabled'), 'info') }}
                      label={t('إشعارات البريد الإلكتروني', 'Email Notifications')}
                      sub={t('استقبال الإشعارات المهمة عبر البريد', 'Receive important notifications via email')}
                    />
                    <Toggle
                      checked={notifNewsletter}
                      onChange={v => { setNotifNewsletter(v); toast(t(v ? 'تم الاشتراك في النشرة' : 'تم إلغاء الاشتراك في النشرة', v ? 'Subscribed to newsletter' : 'Unsubscribed from newsletter'), 'info') }}
                      label={t('النشرة الأسبوعية', 'Weekly Newsletter')}
                      sub={t('نصائح وتحديات وأخبار المجتمع', 'Tips, challenges and community news')}
                    />
                    <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => toast(t('تم حفظ تفضيلات الإشعارات!', 'Notification preferences saved!'), 'success')}
                        style={{ display: 'flex', alignItems: 'center', gap: 7 }}
                      >
                        <Fi n="check" size={13} />
                        {t('حفظ التفضيلات', 'Save Preferences')}
                      </button>
                    </div>
                  </SectionCard>
                </>
              )}

            </div>
          </div>
        </div>
      </main>
    </>
  )
}
