const { spawn } = require('child_process')
const path       = require('path')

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
  java:       'cd /workspace && javac Main.java 2>&1 && java -cp /workspace Main',
}

/**
 * Build a self-contained shell script that:
 *  1. Creates /workspace
 *  2. Decodes each file from base64 heredoc → writes to /workspace
 *  3. Runs the language-specific command
 *
 * Using base64 + heredoc avoids ALL volume-mount issues on Windows.
 */
function buildScript(files, runScript) {
  const writes = files.map(({ name, code }) => {
    const b64  = Buffer.from(code, 'utf8').toString('base64')
    const safe = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_')
    return `base64 -d <<'__B64__' > /workspace/${safe}\n${b64}\n__B64__`
  }).join('\n')

  return `set -e\nmkdir -p /workspace\n${writes}\n${runScript}`
}

// ── Docker availability (cached per process) ────────
let _dockerAvailable = null
async function isDockerAvailable() {
  if (_dockerAvailable !== null) return _dockerAvailable
  return new Promise(resolve => {
    const p = spawn('docker', ['info', '--format', '{{.ServerVersion}}'])
    p.on('close', code => { _dockerAvailable = code === 0; resolve(_dockerAvailable) })
    p.on('error', ()    => { _dockerAvailable = false;     resolve(false) })
  })
}

// ── Main runner ─────────────────────────────────────
function runInDocker({ language, files }, onLine, onDone, onError) {
  const image     = IMAGES[language]
  const runScript = RUN_SCRIPTS[language]
  if (!image || !runScript) { onError(`اللغة غير مدعومة: ${language}`); return }

  const script = buildScript(files, runScript)

  // No -v mount — code is injected inline via the shell script
  const docker = spawn('docker', [
    'run', '--rm',
    '--memory=256m',
    '--cpus=0.5',
    '--network=none',
    image,
    'sh', '-c', script,
  ])

  const timer = setTimeout(() => {
    docker.kill('SIGKILL')
    onError('⏱ انتهت مهلة التنفيذ (١٠ ثوانٍ)')
  }, 10_000)

  docker.stdout.on('data', d => onLine({ text: d.toString(), type: 'output' }))
  docker.stderr.on('data', d => onLine({ text: d.toString(), type: 'error'  }))

  docker.on('close', exitCode => {
    clearTimeout(timer)
    onDone(exitCode ?? 0)
  })

  docker.on('error', err => {
    clearTimeout(timer)
    onError(
      err.code === 'ENOENT'
        ? 'Docker غير مثبت على الخادم'
        : err.message
    )
  })
}

module.exports = { runInDocker, isDockerAvailable }
