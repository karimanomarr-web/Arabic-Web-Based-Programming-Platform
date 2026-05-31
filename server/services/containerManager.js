/**
 * Persistent Docker container manager — backed by Redis.
 * One container per (userId × projectKey × language).
 * Redis TTL handles cleanup automatically (no setInterval needed).
 */

const { spawn } = require('child_process')
const path       = require('path')
const redis      = require('../config/redis')

const IMAGES = {
  python:     'python:3.11-alpine',
  javascript: 'node:20-alpine',
  html:       'node:20-alpine',
  cpp:        'gcc:latest',
  java:       'eclipse-temurin:21-jdk-alpine',
}

const RUN_SCRIPTS = {
  python:     'cd /workspace && python3 main.py',
  javascript: 'cd /workspace && node index.js',
  html:       'echo "✓ الملفات في /workspace:" && ls /workspace',
  cpp:        'cd /workspace && g++ main.cpp -o _prog 2>&1 && ./_prog',
  java:       'cd /workspace && javac *.java 2>&1 && java -cp /workspace Main',
}

function preprocessJavaCode(code) {
  return code.replace(/\bpublic\s+(class|interface|enum|record)\b/g, '$1')
}

function getJavaEntryClass(code) {
  const lines = code.split('\n')
  let currentClass = 'Main'
  for (const line of lines) {
    const m = line.match(/(?:public\s+)?class\s+(\w+)/)
    if (m) currentClass = m[1]
    if (/(?:public\s+static|static\s+public)\s+void\s+main/.test(line)) return currentClass
  }
  return 'Main'
}

const IDLE_TTL = 30 * 60   // 30 min in seconds — Redis expires key automatically

/* ── File injection via base64 heredoc (no volume mount) ── */
function buildScript(files, runScript, language) {
  let effectiveRunScript = runScript
  const processedFiles = language === 'java'
    ? files.map(f => {
        if (f.name === 'Main.java') {
          const entry = getJavaEntryClass(f.code)
          effectiveRunScript = `cd /workspace && javac *.java 2>&1 && java -cp /workspace ${entry}`
          return { ...f, code: preprocessJavaCode(f.code) }
        }
        return f
      })
    : files

  const writes = processedFiles.map(({ name, code }) => {
    const b64  = Buffer.from(code, 'utf8').toString('base64')
    const safe = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_')
    return `base64 -d <<'__B64__' > /workspace/${safe}\n${b64}\n__B64__`
  }).join('\n')
  return `set -e\nmkdir -p /workspace\n${writes}\n${effectiveRunScript}`
}

/* ── Docker availability (checked once per process) ── */
let _dockerOk = null
async function isDockerAvailable() {
  if (_dockerOk !== null) return _dockerOk
  return new Promise(resolve => {
    const p = spawn('docker', ['info', '--format', '{{.ServerVersion}}'])
    p.on('close', c  => { _dockerOk = c === 0; resolve(_dockerOk) })
    p.on('error', () => { _dockerOk = false;   resolve(false) })
  })
}

/* ── ContainerManager ───────────────────────────────── */
class ContainerManager {

  _processes = new Map()   // key → running docker process (for stdin)

  containerKey(userId, projectId, language) {
    return `${userId || 'anon'}:${projectId || 'scratch'}:${language}`
  }

  _rk(key) { return `kodarabi:container:${key}` }

  /* Get or create a persistent container. Returns container ID. */
  async getOrCreate(key, language) {
    const rk = this._rk(key)

    // Try to get existing container from Redis
    try {
      const raw = await redis.get(rk)
      if (raw) {
        const { id } = JSON.parse(raw)
        const alive   = await this._isAlive(id)
        if (alive) {
          await redis.expire(rk, IDLE_TTL)   // reset TTL on every use
          return id
        }
        await redis.del(rk)                  // stale entry — remove
      }
    } catch (e) {
      console.error('[Redis] read error:', e.message)
    }

    // Create fresh container
    const id = await this._create(language)

    try {
      await redis.setEx(rk, IDLE_TTL, JSON.stringify({ id, language, createdAt: Date.now() }))
    } catch (e) {
      console.error('[Redis] write error:', e.message)
    }

    console.log(`[Docker] ✅ Container ${id.slice(0, 12)} created for [${key}]`)
    return id
  }

  /* Execute code inside existing container */
  exec(id, key, files, language, onLine, onDone, onError) {
    const script = buildScript(files, RUN_SCRIPTS[language], language)
    const docker = spawn('docker', ['exec', '-i', id, 'sh', '-c', script])

    if (key) this._processes.set(key, docker)
    const cleanup = () => { if (key) this._processes.delete(key) }

    const timer = setTimeout(() => {
      docker.kill('SIGKILL')
      cleanup()
      onError('⏱ انتهت مهلة التنفيذ (٣٠ ثانية)')
    }, 30_000)

    docker.stdout.on('data', d => onLine({ text: d.toString(), type: 'output' }))
    docker.stderr.on('data', d => onLine({ text: d.toString(), type: 'error'  }))
    docker.on('close', code => { clearTimeout(timer); cleanup(); onDone(code ?? 0) })
    docker.on('error', err  => { clearTimeout(timer); cleanup(); onError(err.message) })
  }

  /* Send input to a running process */
  writeStdin(key, data) {
    const proc = this._processes.get(key)
    if (!proc || !proc.stdin.writable) return false
    try { proc.stdin.write(data); return true } catch { return false }
  }

  /* Install a package (temporarily enables network) */
  install(id, language, pkg, onLine, onDone, onError) {
    const cmds = {
      python:     `pip install --quiet ${pkg} 2>&1`,
      javascript: `npm install --prefix /workspace ${pkg} --save 2>&1`,
    }
    const cmd = cmds[language]
    if (!cmd) { onError('تثبيت الحزم غير مدعوم لهذه اللغة'); return }

    spawn('docker', ['network', 'connect', 'bridge', id]).on('close', () => {
      const docker = spawn('docker', ['exec', '-i', id, 'sh', '-c', cmd])
      docker.stdout.on('data', d => onLine({ text: d.toString(), type: 'output' }))
      docker.stderr.on('data', d => onLine({ text: d.toString(), type: 'error'  }))
      docker.on('close', code => {
        spawn('docker', ['network', 'disconnect', 'bridge', id])
          .on('close', () => onDone(code ?? 0))
      })
      docker.on('error', err => onError(err.message))
    })
  }

  /* Stop and remove a container */
  async stop(key) {
    const rk  = this._rk(key)
    let   cid = null
    try {
      const raw = await redis.get(rk)
      if (raw) { cid = JSON.parse(raw).id; await redis.del(rk) }
    } catch (e) { console.error('[Redis] stop error:', e.message) }

    if (!cid) return
    return new Promise(resolve => {
      spawn('docker', ['rm', '-f', cid])
        .on('close', () => { console.log(`[Docker] 🛑 Stopped ${cid.slice(0, 12)}`); resolve() })
        .on('error', resolve)
    })
  }

  /* Info for a single key */
  async info(key) {
    try {
      const raw = await redis.get(this._rk(key))
      if (!raw) return null
      const { id, language, createdAt } = JSON.parse(raw)
      const ttl = await redis.ttl(this._rk(key))
      return { id: id.slice(0, 12), language, createdAt, ttlSec: ttl }
    } catch { return null }
  }

  /* List all active containers from Redis */
  async list() {
    try {
      const keys = await redis.keys('kodarabi:container:*')
      const result = []
      for (const rk of keys) {
        const raw = await redis.get(rk)
        if (!raw) continue
        const { id, language, createdAt } = JSON.parse(raw)
        const ttl  = await redis.ttl(rk)
        const key  = rk.replace('kodarabi:container:', '')
        result.push({ key, id: id.slice(0, 12), language, createdAt, ttlSec: ttl })
      }
      return result
    } catch { return [] }
  }

  /* ── Private ── */
  async _create(language) {
    const image = IMAGES[language]
    if (!image) throw new Error(`لا توجد صورة Docker لـ: ${language}`)

    return new Promise((resolve, reject) => {
      let id = ''
      const p = spawn('docker', [
        'run', '-d',
        '--memory=256m', '--cpus=0.5',
        '--network=none',
        '--workdir=/workspace',
        image,
        'tail', '-f', '/dev/null',
      ])
      p.stdout.on('data', d => (id += d.toString().trim()))
      p.stderr.on('data', d => console.error('[Docker create]', d.toString().trim()))
      p.on('close', c => c === 0 ? resolve(id) : reject(new Error('فشل إنشاء الحاوية')))
      p.on('error', reject)
    })
  }

  async _isAlive(id) {
    return new Promise(resolve => {
      let out = ''
      const p = spawn('docker', ['inspect', '--format', '{{.State.Running}}', id])
      p.stdout.on('data', d => (out += d.toString()))
      p.on('close', c => resolve(c === 0 && out.trim() === 'true'))
      p.on('error', () => resolve(false))
    })
  }
}

module.exports = { manager: new ContainerManager(), isDockerAvailable, IMAGES }
