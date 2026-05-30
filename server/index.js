require('dotenv').config()
const express      = require('express')
const cors         = require('cors')
const helmet       = require('helmet')
const cookieParser = require('cookie-parser')
const morgan       = require('morgan')
const rateLimit    = require('express-rate-limit')
const { pool }     = require('./config/db')
const redis        = require('./config/redis')
const { RedisStore } = require('rate-limit-redis')

const app  = express()
const PORT = process.env.PORT || 5000

/* ── Security ─────────────────────────────────── */
app.use(helmet())

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? [process.env.FRONTEND_URL]
  : [/^http:\/\/localhost:\d+$/] // allow any localhost port in dev

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}))

/* ── Rate Limiting (Redis-backed) ─────────────── */
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { success:false, message:'طلبات كثيرة جداً من هذا العنوان' },
  store: new RedisStore({
    sendCommand: (...args) => redis.sendCommand(args),
  }),
}))

/* ── Body Parsers ─────────────────────────────── */
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended:true }))
app.use(cookieParser())

/* ── Logger ───────────────────────────────────── */
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'))
}

/* ── Health Check ─────────────────────────────── */
app.get('/api/health', async (req, res) => {
  const [dbOk, redisOk] = await Promise.all([
    pool.query('SELECT 1').then(() => true).catch(() => false),
    redis.ping().then(r => r === 'PONG').catch(() => false),
  ])
  const healthy = dbOk && redisOk
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    status:  healthy ? 'healthy' : 'degraded',
    db:      dbOk    ? 'connected' : 'disconnected',
    redis:   redisOk ? 'connected' : 'disconnected',
    timestamp: new Date(),
  })
})

/* ── Routes ───────────────────────────────────── */
app.use('/api/auth',       require('./routes/auth'))
app.use('/api/ai',         require('./routes/ai'))
app.use('/api/runner',     require('./routes/runner'))
app.use('/api/projects',   require('./routes/projects'))
app.use('/api/challenges', require('./routes/challenges'))
app.use('/api/users',      require('./routes/users'))
app.use('/api/questions',     require('./routes/questions'))
app.use('/api/notifications', require('./routes/notifications'))
app.use('/api/config',        require('./routes/config'))

/* ── 404 ──────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({ success:false, message:`المسار ${req.path} غير موجود` })
})

/* ── Error Handler ────────────────────────────── */
app.use((err, req, res, next) => {
  console.error('Server error:', err.message)
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'خطأ في الخادم' : err.message
  })
})

/* ── Start ────────────────────────────────────── */
app.listen(PORT, async () => {
  console.log(`\n🚀 كود عربي Server running on http://localhost:${PORT}`)
  console.log(`🌍 Accepting requests from: ${process.env.FRONTEND_URL}`)
  console.log(`🤖 Ollama model: ${process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b'} @ ${process.env.OLLAMA_URL || 'http://localhost:11434'}`)
  try {
    await pool.query('SELECT 1')
    console.log('🗄  PostgreSQL connected successfully!')
  } catch (err) {
    console.error('❌ PostgreSQL connection failed:', err.message)
    console.log('💡 Run: npm run db:init to initialize the database')
  }
  try {
    await redis.ping()
    console.log('🔴 Redis connected successfully!\n')
  } catch (err) {
    console.error('❌ Redis connection failed:', err.message)
    console.log('💡 Run: docker start redis-kodarabi\n')
  }
})
