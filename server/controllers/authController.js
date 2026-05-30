const bcrypt  = require('bcryptjs')
const jwt     = require('jsonwebtoken')
const crypto  = require('crypto')
const { query } = require('../config/db')

/* ── Token Helpers ─────────────────────────────── */
const generateAccessToken = (userId, role) =>
  jwt.sign({ userId, role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m'
  })

const generateRefreshToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d'
  })

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex')

/* ── Register ──────────────────────────────────── */
const register = async (req, res) => {
  try {
    const { email, username, password, displayName } = req.body

    if (!email || !username || !password)
      return res.status(400).json({ success: false, message: 'جميع الحقول مطلوبة' })

    if (password.length < 8)
      return res.status(400).json({ success: false, message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' })

    // Check existing
    const existing = await query(
      'SELECT id FROM users WHERE email=$1 OR username=$2',
      [email.toLowerCase(), username.toLowerCase()]
    )
    if (existing.rows.length)
      return res.status(409).json({ success: false, message: 'البريد الإلكتروني أو اسم المستخدم مستخدم مسبقاً' })

    const password_hash = await bcrypt.hash(password, 12)

    const { rows } = await query(
      `INSERT INTO users (email, username, password_hash, display_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, username, role, display_name, points, level`,
      [email.toLowerCase(), username.toLowerCase(), password_hash, displayName || username]
    )
    const user = rows[0]

    const accessToken  = generateAccessToken(user.id, user.role)
    const refreshToken = generateRefreshToken(user.id)

    // Store refresh token hash
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(refreshToken), expiresAt]
    )

    // Set refresh token as httpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return res.status(201).json({
      success: true,
      message: 'تم إنشاء الحساب بنجاح',
      accessToken,
      user: { id:user.id, email:user.email, username:user.username, role:user.role, displayName:user.display_name, points:user.points, level:user.level }
    })
  } catch (err) {
    console.error('register error:', err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Login ─────────────────────────────────────── */
const login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'البريد وكلمة المرور مطلوبان' })

    const { rows } = await query(
      'SELECT id, email, username, role, password_hash, display_name, points, level, is_active FROM users WHERE email=$1',
      [email.toLowerCase()]
    )
    if (!rows.length)
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' })

    const user = rows[0]
    if (!user.is_active)
      return res.status(403).json({ success: false, message: 'الحساب محظور. تواصل مع الدعم.' })

    const isValid = await bcrypt.compare(password, user.password_hash)
    if (!isValid)
      return res.status(401).json({ success: false, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' })

    const accessToken  = generateAccessToken(user.id, user.role)
    const refreshToken = generateRefreshToken(user.id)

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(refreshToken), expiresAt]
    )

    // Update last_active
    await query('UPDATE users SET last_active=NOW(), streak=streak+1 WHERE id=$1', [user.id])

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return res.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      accessToken,
      user: { id:user.id, email:user.email, username:user.username, role:user.role, displayName:user.display_name, points:user.points, level:user.level }
    })
  } catch (err) {
    console.error('login error:', err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Refresh ────────────────────────────────────── */
const refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken
    if (!token)
      return res.status(401).json({ success: false, message: 'لا يوجد توكن تجديد' })

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET)
    const tokenHash = hashToken(token)

    const { rows } = await query(
      'SELECT * FROM refresh_tokens WHERE user_id=$1 AND token_hash=$2 AND expires_at > NOW()',
      [decoded.userId, tokenHash]
    )
    if (!rows.length)
      return res.status(401).json({ success: false, message: 'توكن التجديد غير صالح أو منتهي' })

    // Rotate refresh token
    await query('DELETE FROM refresh_tokens WHERE token_hash=$1', [tokenHash])

    const userRes = await query(
      'SELECT id, role FROM users WHERE id=$1 AND is_active=true',
      [decoded.userId]
    )
    if (!userRes.rows.length)
      return res.status(401).json({ success: false, message: 'المستخدم غير موجود' })

    const user = userRes.rows[0]
    const newAccessToken  = generateAccessToken(user.id, user.role)
    const newRefreshToken = generateRefreshToken(user.id)

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, hashToken(newRefreshToken), expiresAt]
    )

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 7 * 24 * 60 * 60 * 1000
    })

    return res.json({ success: true, accessToken: newAccessToken })
  } catch (err) {
    return res.status(401).json({ success: false, message: 'توكن التجديد غير صالح' })
  }
}

/* ── Logout ─────────────────────────────────────── */
const logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken
    if (token) {
      await query('DELETE FROM refresh_tokens WHERE token_hash=$1', [hashToken(token)])
    }
    res.clearCookie('refreshToken')
    return res.json({ success: true, message: 'تم تسجيل الخروج بنجاح' })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Me ──────────────────────────────────────────── */
const me = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, email, username, role, display_name, bio, country,
              avatar_url, points, level, streak, is_verified, created_at
       FROM users WHERE id=$1`,
      [req.user.id]
    )
    return res.json({ success: true, user: rows[0] })
  } catch {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

module.exports = { register, login, refresh, logout, me }
