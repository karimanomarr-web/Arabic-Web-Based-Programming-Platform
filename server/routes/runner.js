const express    = require('express')
const router     = express.Router()
const { status, execute, stdin, install, stop, containerInfo } = require('../controllers/runnerController')
const { optionalAuth } = require('../middleware/auth')

router.get('/status',    status)
router.get('/container', optionalAuth, containerInfo)
router.post('/execute',  optionalAuth, execute)
router.post('/stdin',    optionalAuth, stdin)
router.post('/install',  optionalAuth, install)
router.delete('/stop',   optionalAuth, stop)

module.exports = router
