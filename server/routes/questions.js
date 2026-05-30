const express = require('express')
const router  = express.Router()
const { list, create } = require('../controllers/questionController')
const { authenticate, optionalAuth } = require('../middleware/auth')

router.get('/',  optionalAuth, list)
router.post('/', authenticate, create)

module.exports = router
