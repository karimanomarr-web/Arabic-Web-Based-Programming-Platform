const express = require('express')
const router  = express.Router()
const { getCountries, getRanks, getStats, getTemplates } = require('../controllers/configController')

router.get('/countries',  getCountries)
router.get('/ranks',      getRanks)
router.get('/stats',      getStats)
router.get('/templates',  getTemplates)

module.exports = router
