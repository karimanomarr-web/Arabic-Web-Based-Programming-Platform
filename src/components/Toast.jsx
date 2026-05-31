import { useState, useCallback, useEffect } from 'react'

const Fi = ({ n, solid, size = 14, color }) => (
  <i className={`fi fi-${solid ? 'ss' : 'rr'}-${n}`}
     style={{ fontSize: size, color, lineHeight: 1, display:'inline-flex', alignItems:'center', flexShrink:0 }} />
)

let _addToast = null

export function useToast() {
  return useCallback((msg, type = 'info', duration = 3500) => {
    _addToast?.({ msg, type, duration, id: Date.now() })
  }, [])
}

const TYPE = {
  success: { icon:'check-circle', solid:true,  color:'#82BF8A', bg:'rgba(130,191,138,0.07)', border:'rgba(130,191,138,0.22)', stripe:'#82BF8A' },
  error:   { icon:'cross-circle', solid:true,  color:'#D4504A', bg:'rgba(212,80,74,0.07)',   border:'rgba(212,80,74,0.22)',   stripe:'#D4504A' },
  warning: { icon:'warning',      solid:false, color:'#D4AF37', bg:'rgba(212,175,55,0.07)',  border:'rgba(212,175,55,0.22)',  stripe:'#D4AF37' },
  info:    { icon:'info-circle',  solid:false, color:'#A897C8', bg:'rgba(168,151,200,0.07)', border:'rgba(168,151,200,0.22)', stripe:'#A897C8' },
}

function ToastItem({ toast, onDismiss }) {
  const [progress, setProgress] = useState(100)
  const cfg = TYPE[toast.type] || TYPE.info

  useEffect(() => {
    const start = Date.now()
    const tick = setInterval(() => {
      const pct = Math.max(0, 100 - ((Date.now() - start) / toast.duration) * 100)
      setProgress(pct)
      if (pct === 0) {
        clearInterval(tick)
        onDismiss(toast.id)
      }
    }, 30)
    return () => clearInterval(tick)
  }, [toast.duration, toast.id, onDismiss])

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      background: cfg.bg,
      border: `1px solid ${cfg.border}`,
      borderInlineStart: `3px solid ${cfg.stripe}`,
      borderRadius: 'var(--r-md)',
      overflow: 'hidden',
      boxShadow: '0 8px 32px rgba(0,0,0,0.55)',
      maxWidth: 360, minWidth: 280,
      animation: 'toastIn 0.32s cubic-bezier(0,0,0.2,1) both',
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px' }}>
        <div style={{
          width:28, height:28, borderRadius:'var(--r-sm)',
          background:`${cfg.stripe}18`,
          display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
        }}>
          <Fi n={cfg.icon} solid={cfg.solid} size={15} color={cfg.color} />
        </div>

        <span style={{ flex:1, fontSize:'0.875rem', lineHeight:1.5, color:'var(--clr-text-primary)', fontWeight:500 }}>
          {toast.msg}
        </span>

        <button
          onClick={() => onDismiss(toast.id)}
          style={{
            background:'none', border:'none',
            color:'var(--clr-text-muted)', cursor:'pointer',
            padding:'4px', borderRadius:'var(--r-sm)',
            display:'flex', alignItems:'center', justifyContent:'center',
            flexShrink:0, transition:'color 0.15s, background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.color='var(--clr-text-primary)'; e.currentTarget.style.background='rgba(255,255,255,0.07)' }}
          onMouseLeave={e => { e.currentTarget.style.color='var(--clr-text-muted)'; e.currentTarget.style.background='none' }}
        >
          <Fi n="cross-small" size={16} />
        </button>
      </div>

      <div style={{ height:2, background:'rgba(255,255,255,0.05)' }}>
        <div style={{
          height:'100%', width:`${progress}%`,
          background: cfg.stripe, opacity:0.65,
          transition:'width 30ms linear',
        }} />
      </div>
    </div>
  )
}

export default function Toast() {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts(prev => prev.filter(x => x.id !== id)), [])

  useEffect(() => {
    _addToast = (toast) => {
      setToasts(prev => {
        // Don't stack duplicate messages
        if (prev.some(t => t.msg === toast.msg)) return prev
        return [...prev, toast]
      })
    }
    return () => { _addToast = null }
  }, [])

  return (
    <>
      <style>{`
        @keyframes toastIn {
          from { opacity:0; transform:translateX(20px) scale(0.96); }
          to   { opacity:1; transform:translateX(0)    scale(1);    }
        }
      `}</style>

      <div style={{
        position:'fixed', bottom:28, insetInlineEnd:28,
        display:'flex', flexDirection:'column', gap:10,
        zIndex:9999,
      }}>
        {toasts.map(t => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </>
  )
}
