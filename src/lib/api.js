export const TOKEN_KEY = 'documind_token'

const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '')

/**
 * Resolve an API path against VITE_API_BASE when configured (production),
 * falling back to relative paths for local Vite dev proxy.
 */
export function apiUrl(path) {
  if (!API_BASE || /^https?:\/\//i.test(path)) return path
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

let sessionExpiredNotified = false

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) {
    sessionExpiredNotified = false
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

function handleExpiredSession() {
  setToken(null)
  if (!sessionExpiredNotified) {
    sessionExpiredNotified = true
    window.dispatchEvent(new CustomEvent('documind:session-expired'))
  }
}

function extractErrorMessage(payload, fallback) {
  if (!payload || typeof payload !== 'object') return fallback
  const { detail } = payload
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => (typeof item === 'string' ? item : item?.msg || JSON.stringify(item)))
      .filter(Boolean)
    if (messages.length > 0) return messages.join('; ')
  }
  return fallback
}

async function request(
  path,
  { method = 'GET', body, headers = {}, auth = true, signal, skipAuthRedirect = false } = {}
) {
  const token = auth ? getToken() : null
  const finalHeaders = { ...headers }

  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`
  }

  let finalBody = body
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json'
    finalBody = JSON.stringify(body)
  }

  const res = await fetch(apiUrl(path), {
    method,
    headers: finalHeaders,
    body: finalBody,
    signal,
  })

  if (res.status === 401 && token && !skipAuthRedirect) {
    handleExpiredSession()
  }

  const contentType = res.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null)

  if (!res.ok) {
    const msg = extractErrorMessage(data, `Request failed (${res.status})`)
    const err = new Error(msg)
    err.status = res.status
    throw err
  }

  return data
}

export const get = (path, opts) => request(path, { ...opts, method: 'GET' })
export const post = (path, body, opts) => request(path, { ...opts, method: 'POST', body })
export const patch = (path, body, opts) => request(path, { ...opts, method: 'PATCH', body })
export const del = (path, opts) => request(path, { ...opts, method: 'DELETE' })

export async function getBlob(path, { signal, auth = true } = {}) {
  const token = auth ? getToken() : null
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  const res = await fetch(apiUrl(path), { method: 'GET', headers, signal })

  if (res.status === 401 && token) {
    handleExpiredSession()
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null)
    const err = new Error(extractErrorMessage(data, `Request failed (${res.status})`))
    err.status = res.status
    throw err
  }

  return res.blob()
}

export function upload(path, formData, { onProgress, auth = true } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', apiUrl(path))

    const token = auth ? getToken() : null
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    }

    if (xhr.upload && typeof onProgress === 'function') {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable && e.total > 0) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      })
    }

    xhr.addEventListener('load', () => {
      if (xhr.status === 401 && token) {
        handleExpiredSession()
      }

      let data = null
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null
      } catch {
        data = xhr.responseText || null
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data)
      } else {
        const msg = extractErrorMessage(data, `Upload failed (${xhr.status})`)
        reject(new Error(msg))
      }
    })

    xhr.addEventListener('error', () => {
      reject(new TypeError('Network error during upload.'))
    })

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload cancelled.'))
    })

    xhr.send(formData)
  })
}
