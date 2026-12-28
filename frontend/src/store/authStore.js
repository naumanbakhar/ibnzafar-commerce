import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../api/axios'

export const useAuth = create(
  persist(
    (set, get) => ({
      user: null,
      access: null,
      refresh: null,
      isAuthenticated: false,
      isSeller: false,

      login: async (email, password) => {
        const res = await api.post('/auth/login/', { email, password })
        const { access, refresh } = res.data
        localStorage.setItem('access', access)
        localStorage.setItem('refresh', refresh)
        const profile = await api.get('/auth/profile/')
        set({
          user: profile.data,
          access, refresh,
          isAuthenticated: true,
          isSeller: profile.data.is_seller || false,
        })
        return profile.data
      },

      register: async (data) => {
        await api.post('/auth/register/', data)
        return get().login(data.email, data.password)
      },

      becomeSeller: async () => {
        // Get fresh token from localStorage
        const token = localStorage.getItem('access')

        if (!token || token === 'undefined' || token === 'null') {
          throw new Error('No login token found. Please log out and log in again.')
        }

        try {
          const res = await api.post('/auth/become-seller/')
          console.log('[becomeSeller] ✅ Success:', res.data)

          const profile = await api.get('/auth/profile/')

          set({ user: profile.data, isSeller: profile.data.is_seller || false })
          return res.data
        } catch (err) {
          console.error('[becomeSeller] ❌ Error:')
          console.error('  Status:', err.response?.status)
          console.error('  Data:', err.response?.data)
          console.error('  Message:', err.message)

          // Throw with full detail
          const status = err.response?.status
          const data = err.response?.data

          let msg = 'Could not upgrade to seller.'
          if (status === 401) {
            msg = 'Session expired. Please log out and log in again.'
          } else if (status === 404) {
            msg = 'Seller endpoint not found. Backend may not be running the latest code.'
          } else if (status === 403) {
            msg = 'Permission denied. Make sure you are logged in.'
          } else if (status === 500) {
            msg = 'Server error: ' + (data?.detail || data?.error || 'Contact support')
          } else if (data?.detail) {
            msg = data.detail
          } else if (data && typeof data === 'object') {
            msg = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(' | ')
          } else if (err.message) {
            msg = err.message
          }

          throw new Error(msg)
        }
      },

      refreshProfile: async () => {
        const token = localStorage.getItem('access')
        if (!token || token === 'undefined') {
          set({ user: null, isAuthenticated: false, isSeller: false })
          return
        }
        try {
          const profile = await api.get('/auth/profile/')
          set({
            user: profile.data,
            isAuthenticated: true,
            isSeller: profile.data.is_seller || false,
          })
        } catch (e) {
          if (e.response?.status === 401) {
            localStorage.removeItem('access')
            localStorage.removeItem('refresh')
            set({ user: null, access: null, refresh: null, isAuthenticated: false, isSeller: false })
          }
        }
      },

      logout: () => {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        set({ user: null, access: null, refresh: null, isAuthenticated: false, isSeller: false })
      },
    }),
    {
      name: 'iz-auth',
      partialize: (s) => ({
        user: s.user, access: s.access, refresh: s.refresh,
        isAuthenticated: s.isAuthenticated, isSeller: s.isSeller,
      }),
    }
  )
)
