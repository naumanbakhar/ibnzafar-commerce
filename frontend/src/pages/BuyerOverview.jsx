import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../store/authStore'

export default function BuyerOverview() {
  const { user, isSeller } = useAuth()
  const [stats, setStats] = useState({ total_orders: 0, pending_orders: 0, delivered_orders: 0, total_spent: 0 })

  useEffect(() => {
    api.get('/auth/buyer-stats/').then(r => setStats(r.data)).catch(() => {})
  }, [])

  const cards = [
    { icon: '📦', label: 'Total Orders', value: stats.total_orders, color: 'from-blue-500 to-blue-700' },
    { icon: '⏳', label: 'Pending', value: stats.pending_orders, color: 'from-amber-500 to-amber-700' },
    { icon: '✅', label: 'Delivered', value: stats.delivered_orders, color: 'from-green-500 to-green-700' },
    { icon: '💰', label: 'Total Spent', value: `Rs ${(stats.total_spent || 0).toLocaleString()}`, color: 'from-purple-500 to-purple-700' },
  ]

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink-900 mb-1">Welcome back, {user?.username}! 👋</h1>
      <p className="text-ink-500 text-sm mb-6">Here's your shopping overview</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
        {cards.map((c, i) => (
          <div key={i} className={`bg-gradient-to-br ${c.color} text-white rounded-2xl p-4 md:p-5 shadow-warm`}>
            <div className="text-2xl md:text-3xl mb-1">{c.icon}</div>
            <div className="text-xs opacity-90">{c.label}</div>
            <div className="text-lg md:text-2xl font-bold mt-1">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <Link to="/buyer/orders" className="bg-white rounded-2xl border border-brand-100 p-5 hover:shadow-warm-lg transition flex items-center gap-4">
          <div className="w-14 h-14 bg-brand-50 rounded-xl flex items-center justify-center text-2xl">📦</div>
          <div>
            <div className="font-bold text-ink-900">View My Orders</div>
            <div className="text-sm text-ink-500">Track your deliveries</div>
          </div>
        </Link>
        <Link to="/products" className="bg-white rounded-2xl border border-brand-100 p-5 hover:shadow-warm-lg transition flex items-center gap-4">
          <div className="w-14 h-14 bg-accent-100 rounded-xl flex items-center justify-center text-2xl">🛍️</div>
          <div>
            <div className="font-bold text-ink-900">Continue Shopping</div>
            <div className="text-sm text-ink-500">Browse our collection</div>
          </div>
        </Link>
      </div>

      {!isSeller && (
        <div className="bg-gradient-to-r from-accent-500 to-brand-600 rounded-2xl p-6 text-white">
          <h2 className="text-xl font-serif font-bold mb-2">💰 Want to earn money?</h2>
          <p className="text-sm text-cream-100 mb-4">Become a seller on Ibn E Zafar and start selling your products in the marketplace.</p>
          <Link to="/become-seller" className="inline-block bg-white text-brand-700 font-bold px-6 py-2.5 rounded-full hover:bg-cream-100 transition">
            Become a Seller →
          </Link>
        </div>
      )}
    </div>
  )
}
