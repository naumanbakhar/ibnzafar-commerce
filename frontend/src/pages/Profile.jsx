import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authStore'
import api from '../api/axios'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    email: '',
    phone: '',
    address: '',
  })
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) {
      setForm({
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
      })
    }
  }, [user])

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)
    setLoading(true)
    try {
      await api.patch('/auth/profile/', form)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save changes')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink-900 mb-1">My Profile</h1>
      <p className="text-ink-500 text-sm mb-6">Manage your account information</p>

      {error && <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">{error}</div>}
      {saved && <div className="mb-4 bg-green-50 border-l-4 border-green-500 text-green-700 p-3 rounded text-sm">✅ Profile updated successfully</div>}

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-brand-100 p-5 md:p-6 space-y-4 max-w-2xl">
        <div className="flex items-center gap-4 pb-4 border-b border-brand-100">
          <div className="w-16 h-16 bg-gradient-to-br from-brand-600 to-brand-900 text-accent-400 rounded-full flex items-center justify-center text-2xl font-bold font-serif">
            {user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <div className="font-serif font-bold text-lg text-ink-900">{user?.username}</div>
            <div className="text-sm text-ink-500">{user?.email}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-1.5">Username</label>
            <input type="text" value={form.username} onChange={e => update('username', e.target.value)}
              className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:border-brand-500 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-1.5">Email</label>
            <input type="email" value={form.email} disabled
              className="w-full px-4 py-2.5 border border-brand-200 rounded-lg bg-cream-100 text-ink-500 text-sm cursor-not-allowed" />
            <p className="text-[10px] text-ink-400 mt-1">Email cannot be changed</p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Phone Number</label>
          <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)}
            placeholder="+92 300 1234567"
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:border-brand-500 text-sm" />
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Default Address</label>
          <textarea value={form.address} onChange={e => update('address', e.target.value)} rows="3"
            placeholder="House #, Street, Area, City"
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:outline-none focus:border-brand-500 text-sm resize-none" />
        </div>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={loading}
            className="btn-gold text-white font-bold px-6 py-2.5 rounded-full disabled:opacity-60 text-sm">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
