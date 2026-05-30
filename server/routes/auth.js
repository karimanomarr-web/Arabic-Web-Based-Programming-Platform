const express = require('express')
const router  = express.Router()
const { register, login, refresh, logout, me } = require('../controllers/authController')
const { authenticate } = require('../middleware/auth')
const rateLimit = require('express-rate-limit')

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { success:false, message:'محاولات كثيرة، حاول بعد 15 دقيقة' }
})

router.post('/register', authLimiter, register)
router.post('/login',    authLimiter, login)
router.post('/refresh',  refresh)
router.post('/logout',   authenticate, logout)
router.get('/me',        authenticate, me)

module.exports = router
