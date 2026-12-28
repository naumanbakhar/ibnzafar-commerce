import { useEffect, useState } from 'react'
import api from '../api/axios'

export default function SellerOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/seller-orders/')
      .then(r => setOrders(r.data.results || r.data))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load orders'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="text-center py-8 text-ink-500">Loading...</div>
  if (error) return <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">{error}</div>

  return (
    <div>
      <h1 className="text-2xl font-serif font-bold text-ink-900 mb-1">Orders Received</h1>
      <p className="text-ink-500 text-sm mb-6">{orders.length} order(s) contain your products</p>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-brand-200 p-12 text-center">
          <div className="text-6xl mb-3">📭</div>
          <h3 className="font-serif font-bold text-ink-900 mb-2">No orders yet</h3>
          <p className="text-ink-500 text-sm">Orders containing your products will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(o => (
            <div key={o.id} className="bg-white rounded-xl border border-brand-100 p-4">
              <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                <div>
                  <div className="font-bold text-ink-900">#{o.order_number}</div>
                  <div className="text-xs text-ink-500">{new Date(o.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-brand-700">Rs {(o.my_subtotal || 0).toLocaleString()}</div>
                  <span className="text-xs font-bold px-2 py-1 rounded-full bg-green-100 text-green-700">{o.status}</span>
                </div>
              </div>
              <div className="text-sm text-ink-600 space-y-1 mb-3">
                <div>👤 {o.full_name} — {o.phone}</div>
                <div>📍 {o.address}</div>
                {o.payment_method && (
                  <div>💳 {o.payment_method.toUpperCase()} — <span className={o.payment_status === 'verified' ? 'text-green-600' : 'text-amber-600'}>{o.payment_status}</span></div>
                )}
              </div>
              <div className="pt-3 border-t border-brand-50 space-y-1">
                {(o.my_items || []).map((item, i) => (
                  <div key={i} className="text-xs text-ink-600 flex justify-between">
                    <span>{item.quantity} × {item.product_name}</span>
                    <span>Rs {(parseFloat(item.price) * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
