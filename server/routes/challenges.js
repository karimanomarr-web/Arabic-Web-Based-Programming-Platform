const express = require('express')
const router  = express.Router()
const { list, daily, getOne, submit, progress, getCategories } = require('../controllers/challengeController')
const { authenticate, optionalAuth } = require('../middleware/auth')

router.get('/',            optionalAuth, list)
router.get('/daily',       optionalAuth, daily)
router.get('/categories',  getCategories)
router.get('/progress',    authenticate, progress)
router.get('/:id',         optionalAuth, getOne)
router.post('/:id/submit', authenticate, submit)

module.exports = router
