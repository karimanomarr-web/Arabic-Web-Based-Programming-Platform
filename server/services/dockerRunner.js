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
  java:       'cd /workspace && javac *.java 2>&1 && java -cp /workspace Main',
}

// Strip public from all top-level Java types (file is always Main.java so none can be public)
function preprocessJavaCode(code) {
  return code.replace(/\bpublic\s+(class|interface|enum|record)\b/g, '$1')
}

// Find which class contains the main method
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

  const script = buildScript(files, runScript, language)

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
