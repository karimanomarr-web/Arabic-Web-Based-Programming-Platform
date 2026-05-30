const express = require('express')
const router  = express.Router()
const { list, create, getOne, update, toggleLike, remove, trendingTags } = require('../controllers/projectController')
const { authenticate, optionalAuth } = require('../middleware/auth')

router.get('/',         optionalAuth, list)
router.get('/tags',     optionalAuth, trendingTags)
router.post('/',        authenticate, create)
router.get('/:id',      optionalAuth, getOne)
router.put('/:id',      authenticate, update)
router.post('/:id/like',authenticate, toggleLike)
router.delete('/:id',  authenticate, remove)

module.exports = router
