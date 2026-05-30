const { query } = require('../config/db')

/* ── Icon map per notification type ── */
const ICONS = {
  welcome:           { icon:'star',         icon_solid:false, icon_color:'#A78BFA', icon_bg:'rgba(167,139,250,0.12)' },
  challenge_solved:  { icon:'check-circle', icon_solid:true,  icon_color:'#22C55E', icon_bg:'rgba(34,197,94,0.12)'   },
  project_published: { icon:'rocket',       icon_solid:false, icon_color:'#FBBF24', icon_bg:'rgba(251,191,36,0.12)'  },
  badge_earned:      { icon:'medal',        icon_solid:true,  icon_color:'#F59E0B', icon_bg:'rgba(245,158,11,0.12)'  },
  new_follower:      { icon:'user-add',     icon_solid:false, icon_color:'#38BDF8', icon_bg:'rgba(56,189,248,0.12)'  },
  system:            { icon:'bell',         icon_solid:false, icon_color:'#C084FC', icon_bg:'rgba(192,132,252,0.12)' },
}

/* ── Create a notification (internal helper) ── */
async function createNotification(userId, type, textAr, textEn = '') {
  const meta = ICONS[type] || ICONS.system
  await query(
    `INSERT INTO notifications (user_id, type, text_ar, text_en, icon, icon_solid, icon_color, icon_bg)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [userId, type, textAr, textEn, meta.icon, meta.icon_solid, meta.icon_color, meta.icon_bg]
  )
}

/* ── List notifications ── */
const list = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`,
      [req.user.id]
    )
    return res.json({ success:true, notifications: rows })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Unread count ── */
const count = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND is_read=false`,
      [req.user.id]
    )
    return res.json({ success:true, count: parseInt(rows[0].count) })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Mark one as read ── */
const markRead = async (req, res) => {
  try {
    await query(
      'UPDATE notifications SET is_read=true WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    )
    return res.json({ success:true })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Mark all as read ── */
const markAllRead = async (req, res) => {
  try {
    await query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id])
    return res.json({ success:true })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

module.exports = { list, count, markRead, markAllRead, createNotification }
