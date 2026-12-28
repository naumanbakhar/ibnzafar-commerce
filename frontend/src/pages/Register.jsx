import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authStore'

export default function Register() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirm: '',
    phone: '',
    address: '',
  })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const register = useAuth((s) => s.register)
  const navigate = useNavigate()

  const update = (k, v) => setForm({ ...form, [k]: v })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setLoading(true)
    try {
      await register({
        username: form.username,
        email: form.email,
        password: form.password,
        phone: form.phone,
        address: form.address,
      })
      navigate('/', { replace: true })
    } catch (err) {
      const data = err.response?.data
      if (data) {
        const firstKey = Object.keys(data)[0]
        setError(`${firstKey}: ${Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey]}`)
      } else {
        setError('Registration failed. Try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-8 md:py-16 bg-cream-100">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6 md:mb-8">
          <div className="w-14 h-14 md:w-16 md:h-16 mx-auto bg-gradient-to-br from-brand-500 to-brand-700 rounded-2xl flex items-center justify-center text-white font-bold text-xl md:text-2xl shadow-lg mb-4">IZ</div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink-900">Create Account</h1>
          <p className="text-ink-500 text-sm mt-1">Join Ibn E Zafar and start shopping</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-brand-100 p-6 md:p-8">
          {error && <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm p-3 rounded">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-ink-700 mb-1.5">Username *</label>
                <input type="text" value={form.username} onChange={(e) => update('username', e.target.value)} required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm" placeholder="john_doe" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink-700 mb-1.5">Phone</label>
                <input type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm" placeholder="+92 300 1234567" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-1.5">Email Address *</label>
              <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm" placeholder="you@example.com" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-ink-700 mb-1.5">Password *</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={form.password} onChange={(e) => update('password', e.target.value)} required
                    className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm" placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-2.5 text-ink-400 hover:text-ink-600 text-xs font-medium">
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-ink-700 mb-1.5">Confirm Password *</label>
                <input type={showPass ? 'text' : 'password'} value={form.confirm} onChange={(e) => update('confirm', e.target.value)} required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm" placeholder="••••••••" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink-700 mb-1.5">Delivery Address</label>
              <textarea value={form.address} onChange={(e) => update('address', e.target.value)} rows="2"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 text-sm resize-none" placeholder="Your full address" />
            </div>

            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input type="checkbox" required className="mt-1 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
              <span className="text-ink-600">I agree to the <Link to="/terms" className="text-brand-600 font-medium">Terms</Link> and <Link to="/privacy" className="text-brand-600 font-medium">Privacy Policy</Link></span>
            </label>

            <button type="submit" disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-bold py-3 rounded-lg transition shadow-md">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="text-center mt-6 pt-6 border-t border-brand-100 text-sm">
            <span className="text-ink-500">Already have an account? </span>
            <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700">Login</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
