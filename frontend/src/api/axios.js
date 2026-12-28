import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

// ─── Helper: check if JWT is expired ───
function isTokenExpired(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return true
    // Decode payload (base64)
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (!payload.exp) return false
    // exp is in seconds
    return Date.now() >= payload.exp * 1000
  } catch {
    return true
  }
}

// ─── Request: only send VALID tokens ───
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access')

  if (token && token !== 'undefined' && token !== 'null') {
    if (!isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`
    } else {
      // Expired token — remove it
      console.warn('[axios] Token expired — clearing')
      localStorage.removeItem('access')
      localStorage.removeItem('refresh')
    }
  }
  return config
})

// ─── Response: on 401, clear tokens ───
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('access')
      localStorage.removeItem('refresh')
      // Optional: redirect to login
      // window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
