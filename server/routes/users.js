const express = require('express')
const router  = express.Router()
const {
  getProfile, getMe, updateProfile, getUserProjects, getStats,
  leaderboard, getMyProjects, follow, getFollowing, getSuggested, getActivity
} = require('../controllers/userController')
const { authenticate, optionalAuth } = require('../middleware/auth')

router.get('/leaderboard',          optionalAuth,  leaderboard)
router.get('/me',                   authenticate,  getMe)
router.get('/me/projects',          authenticate,  getMyProjects)
router.get('/me/following',         authenticate,  getFollowing)
router.get('/me/suggested',         authenticate,  getSuggested)
router.get('/me/activity',          authenticate,  getActivity)
router.put('/me',                   authenticate,  updateProfile)
router.get('/:username',            optionalAuth,  getProfile)
router.get('/:username/projects',   optionalAuth,  getUserProjects)
router.get('/:username/stats',      optionalAuth,  getStats)
router.post('/:username/follow',    authenticate,  follow)

module.exports = router
