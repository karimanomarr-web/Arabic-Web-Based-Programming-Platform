const jwt = require('jsonwebtoken')
const { query } = require('../config/db')

/**
 * Verify JWT access token.
 * Attaches `req.user` on success.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization']
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'لا يوجد توكن مصادقة' })
    }

    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET)

    // Fetch fresh user from DB (so revoked users can't proceed)
    const { rows } = await query(
      'SELECT id, email, username, role, display_name, points, level, is_active FROM users WHERE id = $1',
      [decoded.userId]
    )

    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ success: false, message: 'المستخدم غير موجود أو محظور' })
    }

    req.user = rows[0]
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'انتهت صلاحية التوكن', code: 'TOKEN_EXPIRED' })
    }
    return res.status(401).json({ success: false, message: 'توكن غير صالح' })
  }
}

/**
 * Optional auth — attaches req.user if token present, doesn't fail if absent.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization']
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET)
      const { rows } = await query(
        'SELECT id, email, username, role, display_name FROM users WHERE id = $1 AND is_active = true',
        [decoded.userId]
      )
      if (rows.length) req.user = rows[0]
    }
  } catch { /* ignore */ }
  next()
}

module.exports = { authenticate, optionalAuth }
