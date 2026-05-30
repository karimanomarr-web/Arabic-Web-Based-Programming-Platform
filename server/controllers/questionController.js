const { query } = require('../config/db')

/* ── List Questions ─────────────────────────────── */
const list = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5
    const { rows } = await query(
      `SELECT q.id, q.body, q.answers, q.created_at,
              u.display_name, u.username
       FROM questions q
       LEFT JOIN users u ON u.id = q.user_id
       ORDER BY q.created_at DESC LIMIT $1`,
      [limit]
    )
    return res.json({ success: true, questions: rows })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Create Question ────────────────────────────── */
const create = async (req, res) => {
  try {
    const { body } = req.body
    if (!body?.trim()) return res.status(400).json({ success: false, message: 'نص السؤال مطلوب' })

    const { rows } = await query(
      `INSERT INTO questions (user_id, body) VALUES ($1, $2) RETURNING *`,
      [req.user.id, body.trim()]
    )
    return res.status(201).json({ success: true, question: rows[0] })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

module.exports = { list, create }
