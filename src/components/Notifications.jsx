import { useEffect, useRef, useState, useCallback } from 'react'
import { notificationsAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const Fi = ({ n, solid, size = 14, color, style: s }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display: 'inline-flex', alignItems: 'center', ...s }} />
)

function relTime(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000)
  if (diff < 60)    return 'الآن'
  if (diff < 3600)  return `منذ ${Math.floor(diff / 60)} دقيقة`
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`
  return `منذ ${Math.floor(diff / 86400)} يوم`
}

export default function Notifications({ open, onClose, onCountChange }) {
  const ref = useRef(null)
  const { isLoggedIn } = useAuth()
  const [items,   setItems]   = useState([])
  const [loading, setLoading] = useState(false)

  const fetchNotifs = useCallback(async () => {
    if (!isLoggedIn) return
    setLoading(true)
    try {
      const { data } = await notificationsAPI.list()
      setItems(data.notifications || [])
      const unread = (data.notifications || []).filter(n => !n.is_read).length
      onCountChange?.(unread)
    } catch {}
    finally { setLoading(false) }
  }, [isLoggedIn, onCountChange])

  useEffect(() => { if (open) fetchNotifs() }, [open, fetchNotifs])

  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  const handleRead = async (id) => {
    setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    onCountChange?.(items.filter(n => !n.is_read && n.id !== id).length)
    notificationsAPI.markRead(id).catch(() => {})
  }

  const markAllRead = async () => {
    setItems(prev => prev.map(n => ({ ...n, is_read: true })))
    onCountChange?.(0)
    notificationsAPI.markAllRead().catch(() => {})
  }

  const unreadCount = items.filter(n => !n.is_read).length

  if (!open) return null

  return (
    <div ref={ref} style={{
      position: 'absolute', top: 'calc(100% + 10px)', insetInlineEnd: 0,
      width: 320, background: 'var(--clr-card)', border: '1px solid var(--clr-border)',
      borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-lg)', zIndex: 1000,
      overflow: 'hidden', animation: 'fadeInDown 0.2s ease', direction: 'rtl',
    }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', borderBottom:'1px solid var(--clr-border)', background:'var(--clr-surface)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <Fi n="bell" size={15} color="var(--clr-primary)" />
          <span style={{ fontWeight:700, fontSize:'0.9rem' }}>الإشعارات</span>
          {unreadCount > 0 && (
            <span style={{ fontSize:'0.68rem', fontWeight:700, padding:'1px 7px', background:'var(--clr-primary-dim)', color:'var(--clr-primary)', borderRadius:'var(--r-full)', lineHeight:1.6 }}>
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} style={{ background:'none', border:'none', color:'var(--clr-primary)', fontSize:'0.75rem', cursor:'pointer', fontFamily:'inherit', fontWeight:600, padding:'2px 4px', borderRadius:'var(--r-sm)' }}
            onMouseEnter={e => e.currentTarget.style.background='var(--clr-primary-dim)'}
            onMouseLeave={e => e.currentTarget.style.background='none'}>
            تحديد الكل كمقروء
          </button>
        )}
      </div>

      {/* List */}
      <div style={{ maxHeight:340, overflowY:'auto' }}>
        {loading && (
          <div style={{ textAlign:'center', padding:24, color:'var(--clr-text-muted)', fontSize:'0.82rem' }}>
            جارٍ التحميل...
          </div>
        )}
        {!loading && items.length === 0 && (
          <div style={{ textAlign:'center', padding:32, color:'var(--clr-text-muted)', fontSize:'0.82rem' }}>
            <Fi n="bell" size={28} style={{ marginBottom:8, display:'block', margin:'0 auto 8px' }} />
            لا توجد إشعارات
          </div>
        )}
        {items.map((notif, idx) => (
          <div key={notif.id}
            style={{ display:'flex', alignItems:'flex-start', gap:12, padding:'11px 16px', borderBottom: idx < items.length-1 ? '1px solid var(--clr-border)' : 'none', background: notif.is_read ? 'transparent' : 'rgba(124,92,252,0.04)', cursor:'pointer', transition:'background var(--t-normal)' }}
            onMouseEnter={e => e.currentTarget.style.background='var(--clr-surface)'}
            onMouseLeave={e => e.currentTarget.style.background = notif.is_read ? 'transparent' : 'rgba(124,92,252,0.04)'}
            onClick={() => handleRead(notif.id)}>
            <div style={{ width:34, height:34, borderRadius:'50%', background: notif.icon_bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
              <Fi n={notif.icon} solid={notif.icon_solid} size={15} color={notif.icon_color} />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:'0.84rem', fontWeight: notif.is_read ? 400 : 600, color: notif.is_read ? 'var(--clr-text-secondary)' : 'var(--clr-text-primary)', lineHeight:1.4, marginBottom:3 }}>
                {notif.text_ar}
              </div>
              <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)', display:'flex', alignItems:'center', gap:4 }}>
                <Fi n="clock" size={10} color="var(--clr-text-muted)" />
                {relTime(notif.created_at)}
              </div>
            </div>
            {!notif.is_read && (
              <div style={{ width:7, height:7, borderRadius:'50%', background:'var(--clr-primary)', flexShrink:0, marginTop:6, boxShadow:'0 0 6px rgba(124,92,252,0.6)' }} />
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding:'10px 16px', borderTop:'1px solid var(--clr-border)', background:'var(--clr-surface)', textAlign:'center' }}>
        <button onClick={onClose} style={{ background:'none', border:'none', color:'var(--clr-text-muted)', fontSize:'0.78rem', cursor:'pointer', fontFamily:'inherit' }}
          onMouseEnter={e => e.currentTarget.style.color='var(--clr-text-primary)'}
          onMouseLeave={e => e.currentTarget.style.color='var(--clr-text-muted)'}>
          إغلاق
        </button>
      </div>

      <style>{`@keyframes fadeInDown { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }`}</style>
    </div>
  )
}
