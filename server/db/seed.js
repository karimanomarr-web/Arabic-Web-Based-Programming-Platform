const bcrypt = require('bcryptjs')
const { Pool } = require('pg')
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'kod_arabi',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
})

async function seed() {
  console.log('\n🌱 Seeding demo users...\n')

  const users = [
    { email:'user@kodarabi.com',  username:'demo_user',  displayName:'مستخدم تجريبي', password:'12345678', role:'user',  points:350, level:3 },
    { email:'admin@kodarabi.com', username:'admin',       displayName:'مشرف النظام',   password:'admin1234', role:'admin', points:9999, level:10 },
    { email:'ahmed@kodarabi.com', username:'ahmed_dev',   displayName:'أحمد المطور',   password:'12345678', role:'user',  points:720, level:5 },
    { email:'sara@kodarabi.com',  username:'sara_codes',  displayName:'سارة البرمجية', password:'12345678', role:'user',  points:540, level:4 },
  ]

  for (const u of users) {
    try {
      const hash = await bcrypt.hash(u.password, 12)
      await pool.query(
        `INSERT INTO users (email, username, password_hash, display_name, role, points, level)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           display_name  = EXCLUDED.display_name,
           role          = EXCLUDED.role,
           points        = EXCLUDED.points,
           level         = EXCLUDED.level`,
        [u.email, u.username, hash, u.displayName, u.role, u.points, u.level]
      )
      console.log(`  ✓ ${u.role.padEnd(9)} ${u.email}  (password: ${u.password})`)
    } catch (err) {
      console.warn(`  ⚠ ${u.email}: ${err.message}`)
    }
  }

  console.log('\n✅ Demo users ready!')
  console.log('\n📋 Login credentials:')
  console.log('  user@kodarabi.com   / 12345678  (User)')
  console.log('  admin@kodarabi.com  / admin1234  (Admin)')
  console.log('  ahmed@kodarabi.com  / 12345678')
  console.log('  sara@kodarabi.com   / 12345678\n')
  await pool.end()
}

seed().catch(err => { console.error(err.message); process.exit(1) })
