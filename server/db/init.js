const { Pool } = require('pg')
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'kod_arabi',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  connectionTimeoutMillis: 5000,
})

const run = async (label, sql) => {
  try {
    await pool.query(sql)
    console.log(`  ✓ ${label}`)
  } catch (err) {
    if (err.message.includes('already exists') || err.message.includes('does not exist')) {
      console.log(`  ~ ${label} (skipped)`)
    } else {
      console.warn(`  ⚠ ${label}: ${err.message.slice(0, 100)}`)
    }
  }
}

async function init() {
  console.log('\n🔨 Initializing PostgreSQL database for كود عربي...\n')

  await run('uuid-ossp extension', `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`)

  await run('users table', `
    CREATE TABLE IF NOT EXISTS users (
      id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      email         VARCHAR(255) UNIQUE NOT NULL,
      username      VARCHAR(60)  UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role          VARCHAR(20)  NOT NULL DEFAULT 'user' CHECK (role IN ('user','moderator','admin')),
      display_name  VARCHAR(120),
      bio           TEXT,
      country       VARCHAR(60)  DEFAULT 'SA',
      avatar_url    TEXT,
      points        INTEGER      NOT NULL DEFAULT 0,
      level         INTEGER      NOT NULL DEFAULT 1,
      streak        INTEGER      NOT NULL DEFAULT 0,
      last_active   TIMESTAMPTZ  DEFAULT NOW(),
      is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,
      is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
      created_at    TIMESTAMPTZ  DEFAULT NOW(),
      updated_at    TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('refresh_tokens table', `
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  VARCHAR(255) NOT NULL UNIQUE,
      expires_at  TIMESTAMPTZ  NOT NULL,
      created_at  TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('projects table', `
    CREATE TABLE IF NOT EXISTS projects (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title_ar        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255),
      description_ar  TEXT DEFAULT '',
      description_en  TEXT DEFAULT '',
      language        VARCHAR(30)  NOT NULL DEFAULT 'python',
      code            TEXT         NOT NULL DEFAULT '',
      tags            TEXT[]       DEFAULT '{}',
      is_public       BOOLEAN      NOT NULL DEFAULT TRUE,
      likes           INTEGER      NOT NULL DEFAULT 0,
      views           INTEGER      NOT NULL DEFAULT 0,
      forks           INTEGER      NOT NULL DEFAULT 0,
      ai_generated    BOOLEAN      NOT NULL DEFAULT FALSE,
      created_at      TIMESTAMPTZ  DEFAULT NOW(),
      updated_at      TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('project_likes table', `
    CREATE TABLE IF NOT EXISTS project_likes (
      user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (user_id, project_id)
    )`)

  await run('challenges table', `
    CREATE TABLE IF NOT EXISTS challenges (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      title_ar        VARCHAR(255) NOT NULL,
      title_en        VARCHAR(255) NOT NULL,
      description_ar  TEXT NOT NULL,
      description_en  TEXT NOT NULL,
      difficulty      VARCHAR(10)  NOT NULL DEFAULT 'easy' CHECK (difficulty IN ('easy','medium','hard')),
      points          INTEGER      NOT NULL DEFAULT 50,
      category        VARCHAR(60)  NOT NULL DEFAULT 'algorithm',
      is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
      is_daily        BOOLEAN      NOT NULL DEFAULT FALSE,
      created_at      TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('submissions table', `
    CREATE TABLE IF NOT EXISTS submissions (
      id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
      language     VARCHAR(30)  NOT NULL,
      code         TEXT         NOT NULL,
      status       VARCHAR(20)  NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','wrong_answer','error')),
      score        INTEGER      NOT NULL DEFAULT 0,
      ai_assisted  BOOLEAN      NOT NULL DEFAULT FALSE,
      created_at   TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('ai_conversations table', `
    CREATE TABLE IF NOT EXISTS ai_conversations (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      messages    JSONB NOT NULL DEFAULT '[]',
      model       VARCHAR(60)  DEFAULT 'llama3-70b-8192',
      tokens_used INTEGER      DEFAULT 0,
      created_at  TIMESTAMPTZ  DEFAULT NOW(),
      updated_at  TIMESTAMPTZ  DEFAULT NOW()
    )`)

  await run('follows table', `
    CREATE TABLE IF NOT EXISTS follows (
      follower_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (follower_id, following_id)
    )`)

  await run('questions table', `
    CREATE TABLE IF NOT EXISTS questions (
      id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
      body       TEXT        NOT NULL,
      answers    INTEGER     NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )`)

  // Indexes
  await run('idx_users_email',    `CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email)`)
  await run('idx_users_username', `CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)`)
  await run('idx_projects_user',  `CREATE INDEX IF NOT EXISTS idx_projects_user  ON projects(user_id)`)
  await run('idx_projects_pub',   `CREATE INDEX IF NOT EXISTS idx_projects_pub   ON projects(is_public, created_at DESC)`)
  await run('idx_refresh_user',   `CREATE INDEX IF NOT EXISTS idx_refresh_user   ON refresh_tokens(user_id)`)

  // updated_at trigger function
  await run('set_updated_at function', `
    CREATE OR REPLACE FUNCTION set_updated_at()
    RETURNS TRIGGER LANGUAGE plpgsql AS
    'BEGIN NEW.updated_at = NOW(); RETURN NEW; END'`)

  await run('users_updated_at trigger', `
    DROP TRIGGER IF EXISTS users_updated_at ON users`)
  await run('users_updated_at trigger create', `
    CREATE TRIGGER users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at()`)

  await run('projects_updated_at trigger', `
    DROP TRIGGER IF EXISTS projects_updated_at ON projects`)
  await run('projects_updated_at trigger create', `
    CREATE TRIGGER projects_updated_at
    BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at()`)

  // Seed challenges
  await run('seed challenges', `
    INSERT INTO challenges (title_ar, title_en, description_ar, description_en, difficulty, points, category, is_daily)
    VALUES
      ('مجموع المصفوفة','Array Sum','اكتب دالة تحسب مجموع عناصر مصفوفة','Write a function to sum array elements','easy',30,'algorithm',false),
      ('عكس سلسلة نصية','Reverse String','اعكس السلسلة النصية المعطاة','Reverse the given string','easy',25,'strings',false),
      ('غربال إراتوستينس','Sieve of Eratosthenes','إيجاد كل الأعداد الأولية','Find all prime numbers up to a limit','medium',60,'math',false),
      ('أطول سلسلة فرعية','Longest Common Subsequence','إيجاد أطول سلسلة فرعية مشتركة','Find the LCS of two strings','hard',150,'dynamic_programming',true)
    ON CONFLICT DO NOTHING`)

  console.log('\n✅ Database initialized successfully!')
  console.log('🚀 Run: npm run dev  to start the server\n')
  await pool.end()
}

init().catch(err => {
  console.error('Fatal:', err.message)
  process.exit(1)
})
