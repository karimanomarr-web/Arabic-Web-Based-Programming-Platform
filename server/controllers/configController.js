const { query } = require('../config/db')

const COUNTRIES = [
  { code:'SA',    ar:'السعودية',    en:'Saudi Arabia',  emoji:'🇸🇦' },
  { code:'EG',    ar:'مصر',         en:'Egypt',         emoji:'🇪🇬' },
  { code:'AE',    ar:'الإمارات',    en:'UAE',           emoji:'🇦🇪' },
  { code:'KW',    ar:'الكويت',      en:'Kuwait',        emoji:'🇰🇼' },
  { code:'QA',    ar:'قطر',         en:'Qatar',         emoji:'🇶🇦' },
  { code:'JO',    ar:'الأردن',      en:'Jordan',        emoji:'🇯🇴' },
  { code:'LB',    ar:'لبنان',       en:'Lebanon',       emoji:'🇱🇧' },
  { code:'IQ',    ar:'العراق',      en:'Iraq',          emoji:'🇮🇶' },
  { code:'MA',    ar:'المغرب',      en:'Morocco',       emoji:'🇲🇦' },
  { code:'TN',    ar:'تونس',        en:'Tunisia',       emoji:'🇹🇳' },
  { code:'DZ',    ar:'الجزائر',     en:'Algeria',       emoji:'🇩🇿' },
  { code:'LY',    ar:'ليبيا',       en:'Libya',         emoji:'🇱🇾' },
  { code:'SY',    ar:'سوريا',       en:'Syria',         emoji:'🇸🇾' },
  { code:'YE',    ar:'اليمن',       en:'Yemen',         emoji:'🇾🇪' },
  { code:'SD',    ar:'السودان',     en:'Sudan',         emoji:'🇸🇩' },
  { code:'OM',    ar:'عُمان',       en:'Oman',          emoji:'🇴🇲' },
  { code:'BH',    ar:'البحرين',     en:'Bahrain',       emoji:'🇧🇭' },
  { code:'PS',    ar:'فلسطين',      en:'Palestine',     emoji:'🇵🇸' },
  { code:'OTHER', ar:'دولة أخرى',  en:'Other',         emoji:'🌍' },
]

const RANKS = [
  { min:1,  ar:'مبتدئ',        en:'Beginner',     color:'#80FFB5' },
  { min:5,  ar:'متعلم',         en:'Learner',      color:'#80F4FF' },
  { min:10, ar:'مبرمج',         en:'Programmer',   color:'#C2A0FD' },
  { min:15, ar:'مطور متقدم',   en:'Advanced Dev', color:'#F59E0B' },
  { min:20, ar:'خبير',          en:'Expert',       color:'#FF80B5' },
  { min:30, ar:'أسطورة',        en:'Legend',       color:'#9046FF' },
]

const getCountries = (req, res) => res.json({ success:true, countries: COUNTRIES })

const getRanks = (req, res) => res.json({ success:true, ranks: RANKS })

const getStats = async (req, res) => {
  try {
    const [usersRes, projectsRes, challengesRes, langRes] = await Promise.all([
      query(`SELECT COUNT(*) FROM users       WHERE is_active=true`),
      query(`SELECT COUNT(*) FROM projects    WHERE is_public=true`),
      query(`SELECT COUNT(*) FROM challenges  WHERE is_active=true`),
      query(`SELECT COUNT(DISTINCT language) FROM projects WHERE is_public=true`),
    ])
    return res.json({
      success: true,
      stats: {
        users:      parseInt(usersRes.rows[0].count),
        projects:   parseInt(projectsRes.rows[0].count),
        challenges: parseInt(challengesRes.rows[0].count),
        languages:  parseInt(langRes.rows[0].count),
      }
    })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

const getTemplates = async (req, res) => {
  try {
    const { rows } = await query(`SELECT * FROM project_templates ORDER BY sort_order ASC`)
    return res.json({ success:true, templates: rows })
  } catch (err) {
    res.status(500).json({ success:false, message:'خطأ في الخادم' })
  }
}

module.exports = { getCountries, getRanks, getStats, getTemplates }
