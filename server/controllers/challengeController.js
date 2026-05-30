const { query } = require('../config/db')
const { createNotification } = require('./notificationController')

/* ── List Challenges ─────────────────────────────── */
const list = async (req, res) => {
  try {
    const { difficulty, category, search, page = 1, limit = 20 } = req.query
    const offset = (page - 1) * limit
    const params = []
    let sql = `
      SELECT c.*,
        COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'accepted') AS solved_count,
        COUNT(DISTINCT s.id) AS attempts
      FROM challenges c
      LEFT JOIN submissions s ON s.challenge_id = c.id
      WHERE c.is_active = true
    `
    if (difficulty) { sql += ` AND c.difficulty = $${params.length + 1}`; params.push(difficulty) }
    if (category)   { sql += ` AND c.category   = $${params.length + 1}`; params.push(category) }
    if (search)     { sql += ` AND (c.title_ar ILIKE $${params.length + 1} OR c.title_en ILIKE $${params.length + 1})`; params.push(`%${search}%`) }

    sql += ` GROUP BY c.id ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    const { rows } = await query(sql, params)

    // If user is logged in, mark which ones they solved
    let userSolved = new Set()
    if (req.user) {
      const { rows: solved } = await query(
        `SELECT DISTINCT challenge_id FROM submissions WHERE user_id = $1 AND status = 'accepted'`,
        [req.user.id]
      )
      userSolved = new Set(solved.map(r => r.challenge_id))
    }

    const challenges = rows.map(c => ({ ...c, solved: userSolved.has(c.id) }))
    return res.json({ success: true, challenges })
  } catch (err) {
    console.error('challenges list error:', err.message)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get Daily Challenge ─────────────────────────── */
const daily = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT c.*, COUNT(DISTINCT s.id) AS attempts
       FROM challenges c
       LEFT JOIN submissions s ON s.challenge_id = c.id
       WHERE c.is_daily = true AND c.is_active = true
       GROUP BY c.id ORDER BY c.created_at DESC LIMIT 1`
    )
    if (!rows.length) return res.status(404).json({ success: false, message: 'لا يوجد تحدي اليوم' })
    return res.json({ success: true, challenge: rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get Single Challenge ────────────────────────── */
const getOne = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT c.*, COUNT(DISTINCT s.id) FILTER (WHERE s.status='accepted') AS solved_count
       FROM challenges c
       LEFT JOIN submissions s ON s.challenge_id = c.id
       WHERE c.id = $1 AND c.is_active = true GROUP BY c.id`,
      [req.params.id]
    )
    if (!rows.length) return res.status(404).json({ success: false, message: 'التحدي غير موجود' })

    let userSolved = false
    if (req.user) {
      const { rows: s } = await query(
        `SELECT 1 FROM submissions WHERE user_id=$1 AND challenge_id=$2 AND status='accepted' LIMIT 1`,
        [req.user.id, req.params.id]
      )
      userSolved = s.length > 0
    }
    return res.json({ success: true, challenge: { ...rows[0], solved: userSolved } })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Submit Solution ─────────────────────────────── */
const submit = async (req, res) => {
  try {
    const { language, code, aiAssisted = false } = req.body
    const { id: challengeId } = req.params
    if (!code?.trim()) return res.status(400).json({ success: false, message: 'الكود مطلوب' })

    // Get challenge for points
    const { rows: chal } = await query('SELECT * FROM challenges WHERE id=$1', [challengeId])
    if (!chal.length) return res.status(404).json({ success: false, message: 'التحدي غير موجود' })

    // Check if already solved
    const { rows: prev } = await query(
      `SELECT 1 FROM submissions WHERE user_id=$1 AND challenge_id=$2 AND status='accepted'`,
      [req.user.id, challengeId]
    )

    // For now: mark as accepted (real sandbox execution would go here)
    const status = 'accepted'
    const pts = prev.length ? 0 : chal[0].points // no double points

    const { rows } = await query(
      `INSERT INTO submissions (user_id, challenge_id, language, code, status, score, ai_assisted)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user.id, challengeId, language || 'python', code, status, pts, aiAssisted]
    )

    // Award points & update streak if first solve
    if (!prev.length) {
      await query(
        `UPDATE users SET points = points + $1, streak = streak + 1, last_active = NOW() WHERE id = $2`,
        [pts, req.user.id]
      )
      await query(
        `UPDATE users SET level = GREATEST(1, points / 500 + 1) WHERE id = $1`,
        [req.user.id]
      )
      createNotification(
        req.user.id,
        'challenge_solved',
        `حللت تحدي "${chal[0].title_ar}" وكسبت ${pts} نقطة! 🎉`,
        `You solved "${chal[0].title_en}" and earned ${pts} points! 🎉`
      ).catch(() => {})
    }

    return res.status(201).json({ success: true, submission: rows[0], points: pts, firstSolve: !prev.length })
  } catch (err) {
    console.error('submit error:', err.message)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── User Progress ───────────────────────────────── */
const progress = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT challenge_id, status, MAX(score) as score, COUNT(*) as attempts
       FROM submissions WHERE user_id = $1
       GROUP BY challenge_id, status`,
      [req.user.id]
    )
    return res.json({ success: true, progress: rows })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Category & Difficulty Counts ───────────────── */
const getCategories = async (req, res) => {
  try {
    const [catsRes, diffsRes, totalRes] = await Promise.all([
      query(`SELECT category, COUNT(*) AS count FROM challenges WHERE is_active = true GROUP BY category`),
      query(`SELECT difficulty, COUNT(*) AS count FROM challenges WHERE is_active = true GROUP BY difficulty`),
      query(`SELECT COUNT(*) AS total FROM challenges WHERE is_active = true`),
    ])
    return res.json({
      success:      true,
      categories:   catsRes.rows,
      difficulties: diffsRes.rows,
      total:        parseInt(totalRes.rows[0]?.total || 0),
    })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

module.exports = { list, daily, getOne, submit, progress, getCategories }
