const { query } = require('../config/db')
const { createNotification } = require('./notificationController')

/* ── List Public Projects ───────────────────────── */
const list = async (req, res) => {
  try {
    const { page=1, limit=10, language, search, sort='newest' } = req.query
    const offset = (page - 1) * limit

    const sortMap = {
      newest:     'p.created_at DESC',
      popular:    'p.likes DESC',
      most_viewed:'p.views DESC',
    }
    const orderBy = sortMap[sort] || 'p.created_at DESC'

    let sql = `
      SELECT p.*, u.username, u.display_name, u.avatar_url,
             COUNT(pl.project_id) AS likes_count
      FROM projects p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN project_likes pl ON pl.project_id = p.id
      WHERE p.is_public = true
    `
    const params = []

    if (language) { sql += ` AND p.language = $${params.length+1}`; params.push(language) }
    if (search)   { sql += ` AND (p.title_ar ILIKE $${params.length+1} OR p.title_en ILIKE $${params.length+1})`; params.push(`%${search}%`) }

    sql += ` GROUP BY p.id, u.id ORDER BY ${orderBy} LIMIT $${params.length+1} OFFSET $${params.length+2}`
    params.push(limit, offset)

    const { rows } = await query(sql, params)
    return res.json({ success: true, projects: rows })
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Create Project ─────────────────────────────── */
const create = async (req, res) => {
  try {
    const { titleAr, titleEn, descriptionAr, descriptionEn, language, code, tags, isPublic, aiGenerated } = req.body
    if (!titleAr || !code)
      return res.status(400).json({ success: false, message: 'العنوان والكود مطلوبان' })

    const { rows } = await query(
      `INSERT INTO projects (user_id, title_ar, title_en, description_ar, description_en, language, code, tags, is_public, ai_generated)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [req.user.id, titleAr, titleEn||titleAr, descriptionAr||'', descriptionEn||'', language||'python', code, tags||[], isPublic!==false, aiGenerated||false]
    )

    await query('UPDATE users SET points = points + 10 WHERE id = $1', [req.user.id])
    createNotification(
      req.user.id,
      'project_published',
      `تم نشر مشروعك "${rows[0].title_ar}" بنجاح! +10 نقاط`,
      `Your project "${rows[0].title_en}" was published! +10 points`
    ).catch(() => {})

    return res.status(201).json({ success: true, project: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Get Single Project ─────────────────────────── */
const getOne = async (req, res) => {
  try {
    const { id } = req.params
    const { rows } = await query(
      `SELECT p.*, u.username, u.display_name, u.avatar_url
       FROM projects p JOIN users u ON u.id = p.user_id
       WHERE p.id=$1 AND (p.is_public=true OR p.user_id=$2)`,
      [id, req.user?.id || null]
    )
    if (!rows.length) return res.status(404).json({ success:false, message:'المشروع غير موجود' })

    await query('UPDATE projects SET views=views+1 WHERE id=$1', [id])
    return res.json({ success:true, project:rows[0] })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Like / Unlike ──────────────────────────────── */
const toggleLike = async (req, res) => {
  try {
    const { id } = req.params
    const userId = req.user.id

    const existing = await query('SELECT 1 FROM project_likes WHERE user_id=$1 AND project_id=$2', [userId, id])

    if (existing.rows.length) {
      await query('DELETE FROM project_likes WHERE user_id=$1 AND project_id=$2', [userId, id])
      await query('UPDATE projects SET likes=GREATEST(0,likes-1) WHERE id=$1', [id])
      return res.json({ success:true, liked:false })
    } else {
      await query('INSERT INTO project_likes (user_id, project_id) VALUES ($1,$2)', [userId, id])
      await query('UPDATE projects SET likes=likes+1 WHERE id=$1', [id])
      return res.json({ success:true, liked:true })
    }
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Update Project ─────────────────────────────── */
const update = async (req, res) => {
  try {
    const { id } = req.params
    const { titleAr, titleEn, descriptionAr, descriptionEn, code, tags, isPublic } = req.body

    const { rows } = await query(
      `UPDATE projects SET
         title_ar       = COALESCE($1, title_ar),
         title_en       = COALESCE($2, title_en),
         description_ar = COALESCE($3, description_ar),
         description_en = COALESCE($4, description_en),
         code           = COALESCE($5, code),
         tags           = COALESCE($6, tags),
         is_public      = COALESCE($7, is_public)
       WHERE id = $8 AND user_id = $9
       RETURNING *`,
      [titleAr, titleEn, descriptionAr, descriptionEn, code, tags, isPublic, id, req.user.id]
    )

    if (!rows.length)
      return res.status(404).json({ success: false, message: 'المشروع غير موجود أو غير مصرح' })

    return res.json({ success: true, project: rows[0] })
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

/* ── Delete Project ─────────────────────────────── */
const remove = async (req, res) => {
  try {
    const { id } = req.params
    await query('DELETE FROM projects WHERE id=$1 AND user_id=$2', [id, req.user.id])
    return res.json({ success:true, message:'تم حذف المشروع' })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

/* ── Trending Tags ──────────────────────────────── */
const trendingTags = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 12
    const { rows } = await query(
      `SELECT tag, COUNT(*) AS count
       FROM (SELECT UNNEST(tags) AS tag FROM projects WHERE is_public = true) t
       WHERE tag IS NOT NULL AND tag <> ''
       GROUP BY tag ORDER BY count DESC LIMIT $1`,
      [limit]
    )
    return res.json({ success: true, tags: rows.map(r => r.tag) })
  } catch (err) {
    res.status(500).json({ success: false, message: 'خطأ في الخادم' })
  }
}

module.exports = { list, create, getOne, update, toggleLike, remove, trendingTags }
