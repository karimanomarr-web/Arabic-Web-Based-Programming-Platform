-- ════════════════════════════════════════════
--  كود عربي – PostgreSQL Database Schema
-- ════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  created_at  TIMESTAMPTZ  DEFAULT NOW()
);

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
);

CREATE TABLE IF NOT EXISTS project_likes (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, project_id)
);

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
);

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
);

CREATE TABLE IF NOT EXISTS follows (
  follower_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id)
);

CREATE TABLE IF NOT EXISTS questions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
  body       TEXT        NOT NULL,
  answers    INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  messages    JSONB NOT NULL DEFAULT '[]',
  model       VARCHAR(60)  DEFAULT 'llama3-70b-8192',
  tokens_used INTEGER      DEFAULT 0,
  created_at  TIMESTAMPTZ  DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_projects_user  ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_pub   ON projects(is_public, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_refresh_user   ON refresh_tokens(user_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_updated_at ON users;
CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS projects_updated_at ON projects;
CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();

INSERT INTO challenges (title_ar, title_en, description_ar, description_en, difficulty, points, category, is_daily)
VALUES
  ('مجموع المصفوفة','Array Sum','اكتب دالة تحسب مجموع عناصر مصفوفة','Write a function to sum array elements','easy',30,'algorithm',false),
  ('عكس سلسلة نصية','Reverse String','اعكس السلسلة النصية المعطاة','Reverse the given string','easy',25,'strings',false),
  ('غربال إراتوستينس','Sieve of Eratosthenes','إيجاد كل الأعداد الأولية حتى حد معين','Find all prime numbers up to a limit','medium',60,'math',false),
  ('أطول سلسلة فرعية','Longest Common Subsequence','إيجاد أطول سلسلة فرعية مشتركة','Find the LCS of two strings','hard',150,'dynamic_programming',true)
ON CONFLICT DO NOTHING;
