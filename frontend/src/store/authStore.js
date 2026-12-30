import { create } from 'zustand'
import api from '../api/axios'

const signedOut = { user: null, isAuthenticated: false, isSeller: false, authReady: true }
const account = user => ({ user, isAuthenticated: true, isSeller: !!user.is_seller, authReady: true })
let generation = 0

export const useAuth = create((set, get) => ({
  ...signedOut,
  authReady: false,

  login: async (email, password, remember = false) => {
    const version = ++generation
    await api.get('/auth/browser/csrf/')
    const { data } = await api.post('/auth/browser/login/', { email, password, remember })
    if (version === generation) set(account(data))
    return data
  },

  register: async data => {
    await api.post('/auth/register/', data)
    return get().login(data.email, data.password)
  },

  becomeSeller: async () => {
    try {
      const { data } = await api.post('/auth/become-seller/')
      await get().refreshProfile()
      return data
    } catch (err) {
      throw new Error(err.response?.data?.detail || 'Could not submit seller application.')
    }
  },

  refreshProfile: async () => {
    const version = generation
    try {
      const { data } = await api.get('/auth/profile/')
      if (generation === version) set(account(data))
    } catch (err) {
      if (generation === version) set(signedOut)
    }
  },

  logout: async () => {
    ++generation
    await api.get('/auth/browser/csrf/')
    await api.post('/auth/browser/logout/')
    set(signedOut)
  },
}))

// Session expiration is reflected immediately. A 403 can be a legitimate
// permission or CSRF rejection, so do not treat it as a logout.
api.interceptors.response.use(response => response, err => {
  if (err.response?.status === 401 && useAuth.getState().isAuthenticated) {
    generation++
    useAuth.setState(signedOut)
  }
  return Promise.reject(err)
})
