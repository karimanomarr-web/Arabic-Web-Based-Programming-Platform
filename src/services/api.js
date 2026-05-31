import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send httpOnly refresh cookie
  headers: { 'Content-Type': 'application/json' },
})

/* ── Request Interceptor: attach access token ── */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/* ── Response Interceptor: auto-refresh token ── */
let isRefreshing = false
let failedQueue  = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => error ? prom.reject(error) : prom.resolve(token))
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    if (
      error.response?.status === 401 &&
      error.response?.data?.code === 'TOKEN_EXPIRED' &&
      !original._retry
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`
          return api(original)
        })
      }

      original._retry  = true
      isRefreshing     = true

      try {
        const { data } = await api.post('/auth/refresh')
        const newToken = data.accessToken
        localStorage.setItem('accessToken', newToken)
        api.defaults.headers.common.Authorization = `Bearer ${newToken}`
        processQueue(null, newToken)
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.removeItem('accessToken')
        window.dispatchEvent(new Event('auth:logout'))
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  }
)

export default api

/* ── Named helpers ─────────────────────────────── */
export const authAPI = {
  register: (data)     => api.post('/auth/register', data),
  login:    (data)     => api.post('/auth/login',    data),
  logout:   ()         => api.post('/auth/logout'),
  me:       ()         => api.get('/auth/me'),
}

/* ── Shared SSE reader ── */
async function _readSSE(res, onLine, onDone, onError) {
  const reader  = res.body.getReader()
  const decoder = new TextDecoder()
  let finished  = false
  const finish  = (fn, ...a) => { if (finished) return; finished = true; fn?.(...a) }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      for (const raw of chunk.split('\n')) {
        const t = raw.trim()
        if (!t.startsWith('data: ')) continue
        try {
          const p = JSON.parse(t.slice(6))
          if (p.line)   onLine?.(p.line)
          if (p.status) { /* container status event, ignore */ }
          if (p.error)  { finish(onError, p.error);        return }
          if (p.done)   { finish(onDone, p.exitCode, true); return }
        } catch { /* skip malformed */ }
      }
    }
    finish(onDone, 0, true)
  } catch (err) {
    finish(onError, err.message)
  }
}

/* ── Silent token refresh for raw fetch calls ── */
async function silentRefresh() {
  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })
  if (!res.ok) throw new Error('refresh failed')
  const data = await res.json()
  const newToken = data.accessToken
  localStorage.setItem('accessToken', newToken)
  api.defaults.headers.common.Authorization = `Bearer ${newToken}`
  return newToken
}

async function streamRequest(token, messages, currentCode, language) {
  return fetch(`${BASE_URL}/ai/chat/stream`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ messages, currentCode, language }),
  })
}

export const aiAPI = {
  generate: (prompt, language) => api.post('/ai/generate', { prompt, language }),
  chat:     (messages, currentCode, language) => api.post('/ai/chat', { messages, currentCode, language }),

  chatStream: async (messages, currentCode, language, onToken, onDone, onError) => {
    let token = localStorage.getItem('accessToken')
    let res
    try {
      res = await streamRequest(token, messages, currentCode, language)

      // Auto-refresh on TOKEN_EXPIRED then retry once
      if (res.status === 401) {
        const body = await res.json().catch(() => ({}))
        if (body.code === 'TOKEN_EXPIRED') {
          try {
            token = await silentRefresh()
            res   = await streamRequest(token, messages, currentCode, language)
          } catch {
            localStorage.removeItem('accessToken')
            window.dispatchEvent(new Event('auth:logout'))
            onError?.('انتهت الجلسة، يرجى تسجيل الدخول مجدداً'); return
          }
        } else {
          throw new Error(body.message || 'خطأ في المصادقة')
        }
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.message || 'خطأ في الاتصال')
      }
    } catch (err) {
      onError?.(err.message); return
    }

    const reader  = res.body.getReader()
    const decoder = new TextDecoder()
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n')) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data: ')) continue
          const data = trimmed.slice(6)
          if (data === '[DONE]') { onDone?.(); return }
          try {
            const parsed = JSON.parse(data)
            if (parsed.token != null) onToken(parsed.token)
            if (parsed.error)        throw new Error(parsed.error)
          } catch (e) { if (e.message !== 'JSON parse error') throw e }
        }
      }
      onDone?.()
    } catch (err) {
      onError?.(err.message)
    }
  },
}

export const runnerAPI = {
  status:        ()                      => api.get('/runner/status'),
  containerInfo: (projectId, language)   => api.get('/runner/container', { params: { projectId, language } }),
  stopContainer: (projectId, language)   => api.delete('/runner/stop', { data: { projectId, language } }),

  installStream: async (projectId, language, pkg, onLine, onDone, onError) => {
    const token = localStorage.getItem('accessToken')
    let res
    try {
      res = await fetch(`${BASE_URL}/runner/install`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ projectId, language, package: pkg }),
      })
      if (!res.ok) { const b = await res.json().catch(()=>({})); onError?.(b.message || 'خطأ'); return }
    } catch (e) { onError?.(e.message); return }
    await _readSSE(res, onLine, onDone, onError)
  },

  sendStdin: (projectId, language, data) =>
    api.post('/runner/stdin', { projectId, language, data }),

  executeStream: async (language, files, onLine, onDone, onError, projectId = null) => {
    const token = localStorage.getItem('accessToken')
    let res
    try {
      res = await fetch(`${BASE_URL}/runner/execute`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ language, files, projectId }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        if (body.code === 'DOCKER_UNAVAILABLE') { onDone?.(null, false); return }
        onError?.(body.message || `خطأ HTTP ${res.status}`); return
      }
    } catch (err) {
      onError?.(err.message); return
    }
    await _readSSE(res, onLine, onDone, onError)
  },
}

export const projectsAPI = {
  list:         (params)   => api.get('/projects', { params }),
  create:       (data)     => api.post('/projects', data),
  update:       (id, data) => api.put(`/projects/${id}`, data),
  getOne:       (id)       => api.get(`/projects/${id}`),
  toggleLike:   (id)       => api.post(`/projects/${id}/like`),
  remove:       (id)       => api.delete(`/projects/${id}`),
  trendingTags: (params)   => api.get('/projects/tags', { params }),
}

export const challengesAPI = {
  list:         (params)    => api.get('/challenges', { params }),
  daily:        ()          => api.get('/challenges/daily'),
  getOne:       (id)        => api.get(`/challenges/${id}`),
  submit:       (id, data)  => api.post(`/challenges/${id}/submit`, data),
  progress:     ()          => api.get('/challenges/progress'),
  categories:   ()          => api.get('/challenges/categories'),
}

export const questionsAPI = {
  list:   (params) => api.get('/questions', { params }),
  create: (data)   => api.post('/questions', data),
}

export const notificationsAPI = {
  list:        ()    => api.get('/notifications'),
  count:       ()    => api.get('/notifications/count'),
  markRead:    (id)  => api.put(`/notifications/${id}/read`),
  markAllRead: ()    => api.put('/notifications/read-all'),
}

export const configAPI = {
  countries:  () => api.get('/config/countries'),
  ranks:      () => api.get('/config/ranks'),
  stats:      () => api.get('/config/stats'),
  templates:  () => api.get('/config/templates'),
}

export const usersAPI = {
  leaderboard:    (params)   => api.get('/users/leaderboard', { params }),
  getMe:          ()         => api.get('/users/me'),
  getMeProjects:  ()         => api.get('/users/me/projects'),
  getFollowing:   ()         => api.get('/users/me/following'),
  getSuggested:   ()         => api.get('/users/me/suggested'),
  getActivity:    ()         => api.get('/users/me/activity'),
  updateMe:       (data)     => api.put('/users/me', data),
  follow:         (username) => api.post(`/users/${username}/follow`),
  getProfile:     (username) => api.get(`/users/${username}`),
  getProjects:    (username) => api.get(`/users/${username}/projects`),
  getStats:       (username) => api.get(`/users/${username}/stats`),
}
