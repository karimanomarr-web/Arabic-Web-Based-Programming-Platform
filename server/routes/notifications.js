const express = require('express')
const router  = express.Router()
const { list, count, markRead, markAllRead } = require('../controllers/notificationController')
const { authenticate } = require('../middleware/auth')

router.get('/',              authenticate, list)
router.get('/count',         authenticate, count)
router.put('/read-all',      authenticate, markAllRead)
router.put('/:id/read',      authenticate, markRead)

module.exports = router
