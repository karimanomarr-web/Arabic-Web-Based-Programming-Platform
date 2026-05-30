const express = require('express')
const router  = express.Router()
const { generate, chat, chatStream } = require('../controllers/aiController')
const { authenticate } = require('../middleware/auth')
const rateLimit = require('express-rate-limit')

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { success:false, message:'الرجاء التمهل، حد استخدام AI الدقيقي بلغ' }
})

router.post('/generate',     authenticate, aiLimiter, generate)
router.post('/chat',         authenticate, aiLimiter, chat)
router.post('/chat/stream',  authenticate, aiLimiter, chatStream)

module.exports = router
