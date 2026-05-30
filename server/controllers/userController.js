const { query } = require('../config/db')
const bcrypt = require('bcryptjs')
const { createNotification } = require('./notificationController')

/* ── Get Profile by username ─────────────────────── */
const getProfile = async (req, res) => {
  try {
    const { username } = req.params
    const viewerId = req.user?.id || null

    const { rows } = await query(
      `SELECT u.id, u.username, u.display_name, u.bio, u.country, u.avatar_url,
              u.points, u.level, u.streak, u.created_at,
              (SELECT COUNT(*) FROM projects    WHERE user_id=u.id AND is_public=true)   AS projects_count,
              (SELECT COUNT(*) FROM submissions WHERE user_id=u.id AND status='accepted') AS solved_count,
              (SELECT COUNT(*) FROM follows     WHERE following_id=u.id)                  AS followers_count,
              CASE WHEN $2::uuid IS NOT NULL AND EXISTS(
                SELECT 1 FROM follows WHERE follower_id=$2 AND following_id=u.id
              ) THEN true ELSE false END AS is_following
       FROM users u WHERE u.username = $1 AND u.is_active = true`,
      [username, viewerId]
    )
    if (!rows.length) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' })
    return res.json({ success: true, user: rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get My Profile ──────────────────────────────── */
const getMe = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT id, username, display_name, email, bio, country, avatar_url,
              points, level, streak, role, created_at, is_verified,
              (SELECT COUNT(*) FROM projects    WHERE user_id=u.id AND is_public=true)   AS projects_count,
              (SELECT COUNT(*) FROM submissions WHERE user_id=u.id AND status='accepted') AS solved_count,
              (SELECT COUNT(*) FROM submissions WHERE user_id=u.id)                       AS total_submissions,
              (SELECT COUNT(*) FROM follows     WHERE following_id=u.id)                  AS followers_count,
              (SELECT COUNT(*) FROM follows     WHERE follower_id=u.id)                   AS following_count
       FROM users u WHERE u.id = $1`,
      [req.user.id]
    )
    if (!rows.length) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' })
    return res.json({ success: true, user: rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Update Profile ──────────────────────────────── */
const updateProfile = async (req, res) => {
  try {
    const { displayName, bio, country, avatarUrl, currentPassword, newPassword } = req.body

    // Handle password change
    if (newPassword) {
      if (!currentPassword)
        return res.status(400).json({ success: false, message: 'كلمة المرور الحالية مطلوبة' })
      if (newPassword.length < 8)
        return res.status(400).json({ success: false, message: 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' })

      const { rows: userRows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id])
      const isValid = await bcrypt.compare(currentPassword, userRows[0].password_hash)
      if (!isValid)
        return res.status(401).json({ success: false, message: 'كلمة المرور الحالية غير صحيحة' })

      const password_hash = await bcrypt.hash(newPassword, 12)
      await query('UPDATE users SET password_hash=$1 WHERE id=$2', [password_hash, req.user.id])

      // If only password change (no profile fields), return success
      if (!displayName && bio === undefined && country === undefined && !avatarUrl)
        return res.json({ success: true, message: 'تم تغيير كلمة المرور بنجاح' })
    }

    const { rows } = await query(
      `UPDATE users SET
         display_name = COALESCE($1, display_name),
         bio          = COALESCE($2, bio),
         country      = COALESCE($3, country),
         avatar_url   = COALESCE($4, avatar_url)
       WHERE id = $5 RETURNING id, username, display_name, bio, country, avatar_url`,
      [displayName || null, bio ?? null, country ?? null, avatarUrl || null, req.user.id]
    )
    return res.json({ success: true, user: rows[0] })
  } catch (err) {
    console.error('updateProfile error:', err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get User Projects ───────────────────────────── */
const getUserProjects = async (req, res) => {
  try {
    const { username } = req.params
    const { rows: user } = await query('SELECT id FROM users WHERE username=$1', [username])
    if (!user.length) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' })

    const { rows } = await query(
      `SELECT p.*, u.username, u.display_name
       FROM projects p JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1 AND p.is_public = true
       ORDER BY p.created_at DESC LIMIT 20`,
      [user[0].id]
    )
    return res.json({ success: true, projects: rows })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get User Stats ──────────────────────────────── */
const getStats = async (req, res) => {
  try {
    const { username } = req.params
    const { rows: user } = await query('SELECT id FROM users WHERE username=$1', [username])
    if (!user.length) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' })

    const uid = user[0].id

    const [statsRes, byDiffRes, activityRes] = await Promise.all([
      query(
        `SELECT
           COUNT(*) FILTER (WHERE status='accepted') AS solved,
           COUNT(*) AS total_submissions,
           SUM(score) FILTER (WHERE status='accepted') AS total_score
         FROM submissions WHERE user_id=$1`,
        [uid]
      ),
      query(
        `SELECT c.difficulty, COUNT(*) FILTER (WHERE s.status='accepted') AS solved
         FROM challenges c
         JOIN submissions s ON s.challenge_id = c.id
         WHERE s.user_id = $1
         GROUP BY c.difficulty`,
        [uid]
      ),
      query(
        `SELECT DATE(created_at) as date, COUNT(*) as count
         FROM submissions WHERE user_id=$1 AND created_at > NOW() - INTERVAL '365 days'
         GROUP BY DATE(created_at) ORDER BY date DESC`,
        [uid]
      ),
    ])

    const byDiff = { easy: 0, medium: 0, hard: 0 }
    byDiffRes.rows.forEach(r => { byDiff[r.difficulty] = parseInt(r.solved) })

    return res.json({
      success: true,
      stats: { ...statsRes.rows[0], byDifficulty: byDiff, activity: activityRes.rows }
    })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Leaderboard ─────────────────────────────────── */
const leaderboard = async (req, res) => {
  try {
    const { limit = 10, period = 'all' } = req.query

    let dateFilter = ''
    if (period === 'weekly')  dateFilter = `AND s.created_at > NOW() - INTERVAL '7 days'`
    if (period === 'monthly') dateFilter = `AND s.created_at > NOW() - INTERVAL '30 days'`

    const { rows } = await query(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.level,
              u.points, u.streak,
              COUNT(DISTINCT s.id) FILTER (WHERE s.status='accepted' ${dateFilter}) AS weekly_solved,
              RANK() OVER (ORDER BY u.points DESC) AS rank
       FROM users u
       LEFT JOIN submissions s ON s.user_id = u.id
       WHERE u.is_active = true
       GROUP BY u.id
       ORDER BY u.points DESC LIMIT $1`,
      [limit]
    )
    return res.json({ success: true, leaderboard: rows })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get My Projects ─────────────────────────────── */
const getMyProjects = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM projects WHERE user_id=$1 ORDER BY created_at DESC`,
      [req.user.id]
    )
    return res.json({ success: true, projects: rows })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Follow / Unfollow (toggle) ──────────────────── */
const follow = async (req, res) => {
  try {
    const { username } = req.params
    const { rows: target } = await query('SELECT id FROM users WHERE username=$1 AND is_active=true', [username])
    if (!target.length) return res.status(404).json({ success:false, message:'المستخدم غير موجود' })
    const targetId = target[0].id
    if (targetId === req.user.id) return res.status(400).json({ success:false, message:'لا يمكنك متابعة نفسك' })

    const { rows: existing } = await query(
      'SELECT 1 FROM follows WHERE follower_id=$1 AND following_id=$2',
      [req.user.id, targetId]
    )
    if (existing.length) {
      await query('DELETE FROM follows WHERE follower_id=$1 AND following_id=$2', [req.user.id, targetId])
      return res.json({ success:true, following:false })
    } else {
      await query('INSERT INTO follows (follower_id, following_id) VALUES ($1,$2)', [req.user.id, targetId])
      createNotification(
        targetId,
        'new_follower',
        `بدأ ${req.user.username || 'مستخدم'} متابعتك`,
        `${req.user.username || 'Someone'} started following you`
      ).catch(() => {})
      return res.json({ success:true, following:true })
    }
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Get My Following List ───────────────────────── */
const getFollowing = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.level, u.points
       FROM follows f
       JOIN users u ON u.id = f.following_id
       WHERE f.follower_id = $1 AND u.is_active = true
       ORDER BY f.created_at DESC LIMIT 20`,
      [req.user.id]
    )
    return res.json({ success:true, following: rows })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Get Suggested Users (not yet followed) ─────── */
const getSuggested = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.level, u.points
       FROM users u
       WHERE u.is_active = true AND u.id != $1
         AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = $1)
       ORDER BY u.points DESC LIMIT 5`,
      [req.user.id]
    )
    return res.json({ success:true, users: rows })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Get My Recent Activity ──────────────────────── */
const getActivity = async (req, res) => {
  try {
    const [subsRes, projRes] = await Promise.all([
      query(
        `SELECT s.created_at, s.status, s.score,
                c.title_ar, c.title_en, c.category, c.difficulty
         FROM submissions s
         JOIN challenges c ON c.id = s.challenge_id
         WHERE s.user_id = $1 AND s.status = 'accepted'
         ORDER BY s.created_at DESC LIMIT 8`,
        [req.user.id]
      ),
      query(
        `SELECT created_at, title_ar, title_en, likes, language
         FROM projects WHERE user_id=$1 AND is_public=true
         ORDER BY created_at DESC LIMIT 5`,
        [req.user.id]
      ),
    ])

    const activity = [
      ...subsRes.rows.map(s => ({ type:'submission', ...s })),
      ...projRes.rows.map(p => ({ type:'project',    ...p })),
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10)

    return res.json({ success:true, activity })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

module.exports = { getProfile, getMe, updateProfile, getUserProjects, getStats, leaderboard, getMyProjects, follow, getFollowing, getSuggested, getActivity }
