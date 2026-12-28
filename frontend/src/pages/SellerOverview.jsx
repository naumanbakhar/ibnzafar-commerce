import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../store/authStore'

export default function SellerOverview() {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    total_products: 0, active_products: 0, out_of_stock: 0,
    total_orders: 0, total_items_sold: 0, total_revenue: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/auth/seller-stats/')
      .then(r => setStats(r.data))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load stats'))
      .finally(() => setLoading(false))
  }, [])

  const cards = [
    { icon: '🛍️', label: 'Total Products', value: stats.total_products, color: 'from-blue-500 to-blue-700' },
    { icon: '✅', label: 'Active', value: stats.active_products, color: 'from-green-500 to-green-700' },
    { icon: '📥', label: 'Orders', value: stats.total_orders, color: 'from-purple-500 to-purple-700' },
    { icon: '💰', label: 'Revenue', value: `Rs ${(stats.total_revenue || 0).toLocaleString()}`, color: 'from-amber-500 to-amber-700' },
  ]

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink-900 mb-1">Seller Dashboard 🏪</h1>
      <p className="text-ink-500 text-sm mb-6">Welcome, {user?.username}</p>

      {error && <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">{error}</div>}

      {loading ? (
        <div className="text-center py-8 text-ink-500">Loading stats...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-8">
            {cards.map((c, i) => (
              <div key={i} className={`bg-gradient-to-br ${c.color} text-white rounded-2xl p-4 md:p-5 shadow-warm`}>
                <div className="text-2xl md:text-3xl mb-1">{c.icon}</div>
                <div className="text-xs opacity-90">{c.label}</div>
                <div className="text-lg md:text-2xl font-bold mt-1">{c.value}</div>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Link to="/seller/add-product" className="bg-white rounded-2xl border border-brand-100 p-5 hover:shadow-warm-lg transition text-center">
              <div className="text-4xl mb-2">➕</div>
              <div className="font-bold text-ink-900">Add Product</div>
              <div className="text-xs text-ink-500 mt-1">List a new item</div>
            </Link>
            <Link to="/seller/products" className="bg-white rounded-2xl border border-brand-100 p-5 hover:shadow-warm-lg transition text-center">
              <div className="text-4xl mb-2">🛍️</div>
              <div className="font-bold text-ink-900">My Products</div>
              <div className="text-xs text-ink-500 mt-1">Manage listings</div>
            </Link>
            <Link to="/seller/orders" className="bg-white rounded-2xl border border-brand-100 p-5 hover:shadow-warm-lg transition text-center">
              <div className="text-4xl mb-2">📥</div>
              <div className="font-bold text-ink-900">Orders</div>
              <div className="text-xs text-ink-500 mt-1">View sales</div>
            </Link>
          </div>

          {stats.out_of_stock > 0 && (
            <div className="mt-6 bg-amber-50 border-l-4 border-amber-500 p-4 rounded-lg">
              <p className="text-amber-800 text-sm font-semibold">⚠️ {stats.out_of_stock} product(s) out of stock — update inventory!</p>
              <Link to="/seller/products" className="text-amber-700 text-sm font-medium underline">View products →</Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}
