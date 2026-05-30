// Real code execution engine
// Docker  → backend container (Python, JS, C++, Java) — preferred when available
// Python  → Pyodide fallback (WebAssembly, browser)
// JS      → sandboxed iframe fallback
// HTML    → caller should open the preview panel

import { runnerAPI } from './api'

const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/'

const ENTRY_FILE = {
  python: 'main.py', javascript: 'index.js', cpp: 'main.cpp', java: 'Main.java',
}

// ── Docker availability — checked once per session ──
let _dockerAvailable = null
async function checkDocker() {
  if (_dockerAvailable !== null) return _dockerAvailable
  try {
    const res = await runnerAPI.status()
    _dockerAvailable = res.data?.docker === true
  } catch {
    _dockerAvailable = false
  }
  return _dockerAvailable
}

// ── Docker backend execution ────────────────────────
async function runViaDocker(lang, files, onStatus, onLine, projectId) {
  onStatus?.('🐳 جارٍ التشغيل في حاوية Docker...')
  let settled = false

  return new Promise((resolve, reject) => {
    const settle = (fn, val) => { if (settled) return; settled = true; fn(val) }

    runnerAPI.executeStream(
      lang, files,
      (line) => onLine?.(line),
      (exitCode, dockerUsed) => {
        if (!dockerUsed) { settle(resolve, null); return }
        const errorText = exitCode !== 0
          ? `خطأ في التنفيذ (exit ${exitCode})`
          : null
        settle(resolve, { lines: [], error: errorText })
      },
      (err) => settle(reject, new Error(err)),
      projectId,
    )
  })
}

// ── JavaScript via sandboxed iframe ────────────────
function fmt(v) {
  if (v === null || v === undefined) return String(v)
  if (typeof v === 'object') { try { return JSON.stringify(v, null, 2) } catch { return String(v) } }
  return String(v)
}

export function runJS(code) {
  return new Promise((resolve) => {
    const lines  = []
    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'display:none;width:0;height:0;position:fixed;'
    document.body.appendChild(iframe)

    const win = iframe.contentWindow
    win.alert   = (m) => lines.push({ text: `⚠ alert: ${m}`, type: 'info' })
    win.confirm = () => false
    win.prompt  = () => ''
    win.console = {
      log:   (...a) => lines.push({ text: a.map(fmt).join(' '), type: 'output' }),
      info:  (...a) => lines.push({ text: a.map(fmt).join(' '), type: 'info'   }),
      warn:  (...a) => lines.push({ text: '⚠ ' + a.map(fmt).join(' '), type: 'warn'  }),
      error: (...a) => lines.push({ text: '✗ ' + a.map(fmt).join(' '), type: 'error' }),
    }

    let done = false
    const finish = (err) => {
      if (done) return; done = true
      clearTimeout(timer)
      try { document.body.removeChild(iframe) } catch {}
      resolve({ lines, error: err })
    }

    const timer = setTimeout(() => finish('انتهت المهلة — الكود يستغرق أكثر من ٥ ثوانٍ'), 5000)
    try { win.eval(code); finish(null) } catch (e) { finish(e.message) }
  })
}

// ── Python via Pyodide ──────────────────────────────
let _pyodide   = null
let _pyPromise = null

async function getPyodide(onStatus) {
  if (_pyodide) return _pyodide
  if (_pyPromise) { onStatus?.('جارٍ تشغيل Python...'); return _pyPromise }

  _pyPromise = (async () => {
    if (!window.loadPyodide) {
      onStatus?.('جارٍ تحميل Python... (مرة واحدة فقط ٣-٥ ث)')
      await new Promise((ok, fail) => {
        const s = document.createElement('script')
        s.src = PYODIDE_CDN + 'pyodide.js'
        s.onload = ok
        s.onerror = () => fail(new Error('فشل تحميل Python — تحقق من الاتصال'))
        document.head.appendChild(s)
      })
    }
    onStatus?.('جارٍ تشغيل بيئة Python...')
    _pyodide = await window.loadPyodide({ indexURL: PYODIDE_CDN })
    return _pyodide
  })()

  return _pyPromise
}

export async function runPython(code, onStatus, onLine) {
  const py    = await getPyodide(onStatus)
  const lines = []

  py.setStdout({ batched: (s) => s.split('\n').filter(Boolean).forEach(l => {
    const item = { text: l, type: 'output' }; lines.push(item); onLine?.(item)
  })})
  py.setStderr({ batched: (s) => s.split('\n').filter(Boolean).forEach(l => {
    const item = { text: l, type: 'error' };  lines.push(item); onLine?.(item)
  })})

  try {
    await py.runPythonAsync(code)
    return { lines, error: null }
  } catch (e) {
    const msg = String(e.message || e).split('\n').filter(Boolean).at(-1) || String(e)
    return { lines, error: msg }
  }
}

// ── Main entry point ────────────────────────────────
export async function execute(lang, code, onStatus, onLine, files = null, projectId = null) {
  const execFiles = files?.length
    ? files.map(f => ({ name: f.name, code: f.code }))
    : [{ name: ENTRY_FILE[lang] || 'main.txt', code }]

  // Try Docker first
  const dockerOk = await checkDocker()
  if (dockerOk) {
    try {
      const result = await runViaDocker(lang, execFiles, onStatus, onLine, projectId)
      if (result !== null) return result
    } catch (e) {
      // Docker ran but failed — return error with lines collected so far
      return { lines: [], error: e.message }
    }
  }

  // Browser fallbacks
  if (lang === 'javascript') return runJS(code)
  if (lang === 'python')     return runPython(code, onStatus, onLine)

  const label = { cpp: 'C++', java: 'Java' }[lang] || lang
  return {
    lines: [
      { text: `⚠  ${label} يتطلب Docker على الخادم`, type: 'warn' },
      { text: '💡 شغّل: docker pull gcc:latest', type: 'info' },
    ],
    error: null, unsupported: true,
  }
}
