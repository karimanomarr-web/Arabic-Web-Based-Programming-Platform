/**
 * Role-based authorization middleware.
 * Usage: authorize('admin') or authorize('admin', 'moderator')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول أولاً' })
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'ليس لديك صلاحية للوصول إلى هذا المورد',
        required: roles,
        current: req.user.role
      })
    }
    next()
  }
}

/**
 * Check ownership: user must own the resource OR be admin/moderator
 */
const ownerOrAdmin = (getOwnerId) => async (req, res, next) => {
  try {
    const ownerId = await getOwnerId(req)
    if (req.user.id === ownerId || ['admin','moderator'].includes(req.user.role)) {
      return next()
    }
    return res.status(403).json({ success: false, message: 'لا تملك صلاحية تعديل هذا المورد' })
  } catch {
    return res.status(500).json({ success: false, message: 'خطأ في التحقق من الصلاحيات' })
  }
}

module.exports = { authorize, ownerOrAdmin }
