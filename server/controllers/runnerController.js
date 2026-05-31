const { manager, isDockerAvailable } = require('../services/containerManager')

// GUI libraries that require a display — not supported in headless Docker
const GUI_LIBS = ['tkinter', 'wx', 'PyQt4', 'PyQt5', 'PyQt6', 'PySide2', 'PySide6', 'kivy', 'pyglet']

function detectUnsupportedLibs(files) {
  const code = files.map(f => f.code).join('\n')
  return GUI_LIBS.find(lib => new RegExp(`(?:import|from)\\s+${lib}\\b`).test(code))
}

/* GET /api/runner/status */
const status = async (req, res) => {
  const docker = await isDockerAvailable()
  res.json({ success: true, docker, containers: manager.list() })
}

/* POST /api/runner/execute  (SSE)
   Body: { projectId, language, files: [{ name, code }] } */
const execute = async (req, res) => {
  const { projectId, language, files } = req.body
  if (!language || !Array.isArray(files) || files.length === 0)
    return res.status(400).json({ success: false, message: 'language و files مطلوبان' })

  const dockerOk = await isDockerAvailable()
  if (!dockerOk)
    return res.status(503).json({ success: false, message: 'Docker غير متاح', code: 'DOCKER_UNAVAILABLE' })

  res.setHeader('Content-Type',      'text/event-stream')
  res.setHeader('Cache-Control',     'no-cache')
  res.setHeader('Connection',        'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders()

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`)

  const userId  = req.user?.id || 'anon'
  const key     = manager.containerKey(userId, projectId, language)

  // Reject GUI libraries before touching Docker
  if (language === 'python') {
    const guiLib = detectUnsupportedLibs(files)
    if (guiLib) {
      send({ line: { type: 'error',   text: `❌ مكتبة ${guiLib} تحتاج واجهة رسومية (GUI) غير مدعومة` } })
      send({ line: { type: 'info',    text: '💡 البدائل المدعومة: matplotlib للرسوم، turtle غير مدعوم، أو اكتب كود بدون واجهة رسومية' } })
      send({ done: true, exitCode: 0 })
      res.end()
      return
    }
  }

  try {
    const containerId = await manager.getOrCreate(key, language)
    send({ status: 'running', containerId: containerId.slice(0, 12) })

    manager.exec(
      containerId, key, files, language,
      (line) => send({ line }),
      (code) => { send({ done: true, exitCode: code }); res.end() },
      (err)  => { send({ error: err });                  res.end() },
    )
  } catch (err) {
    send({ error: err.message }); res.end()
  }
}

/* POST /api/runner/install  (SSE)
   Body: { projectId, language, package } */
const install = async (req, res) => {
  const { projectId, language, package: pkg } = req.body
  if (!language || !pkg)
    return res.status(400).json({ success: false, message: 'language و package مطلوبان' })

  const dockerOk = await isDockerAvailable()
  if (!dockerOk)
    return res.status(503).json({ success: false, message: 'Docker غير متاح', code: 'DOCKER_UNAVAILABLE' })

  res.setHeader('Content-Type',  'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.flushHeaders()

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`)

  const key = manager.containerKey(req.user?.id || 'anon', projectId, language)

  try {
    const containerId = await manager.getOrCreate(key, language)
    send({ status: 'installing', package: pkg })

    manager.install(
      containerId, language, pkg,
      (line) => send({ line }),
      (code) => { send({ done: true, exitCode: code }); res.end() },
      (err)  => { send({ error: err });                  res.end() },
    )
  } catch (err) {
    send({ error: err.message }); res.end()
  }
}

/* POST /api/runner/stdin
   Body: { projectId, language, data } */
const stdin = async (req, res) => {
  const { projectId, language, data } = req.body
  if (data === undefined || data === null)
    return res.status(400).json({ success: false, message: 'data مطلوب' })

  const userId = req.user?.id || 'anon'
  const key    = manager.containerKey(userId, projectId, language)
  const ok     = manager.writeStdin(key, data)
  res.json({ success: ok })
}

/* DELETE /api/runner/stop
   Body: { projectId, language } */
const stop = async (req, res) => {
  const { projectId, language } = req.body
  const key = manager.containerKey(req.user?.id || 'anon', projectId, language)
  await manager.stop(key)
  res.json({ success: true })
}

/* GET /api/runner/container?projectId=&language= */
const containerInfo = (req, res) => {
  const { projectId, language } = req.query
  const key  = manager.containerKey(req.user?.id || 'anon', projectId, language)
  const info = manager.info(key)
  res.json({ success: true, container: info })
}

module.exports = { status, execute, stdin, install, stop, containerInfo }
