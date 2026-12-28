import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Loader from '../components/Loader'

export default function MyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/orders/')
      .then(res => setOrders(res.data.results || res.data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [])

  const getStatusColor = (status) => {
    if (status === 'pending') return 'bg-amber-100 text-amber-800'
    if (status === 'awaiting_payment') return 'bg-purple-100 text-purple-800'
    if (status === 'confirmed') return 'bg-green-100 text-green-800'
    if (status === 'shipped') return 'bg-blue-100 text-blue-800'
    if (status === 'delivered') return 'bg-emerald-100 text-emerald-800'
    return 'bg-gray-100 text-gray-800'
  }

  if (loading) return <Loader text="Loading your orders..." />

  if (orders.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">No orders yet</h2>
        <p className="text-gray-500 mb-6">You haven't placed any orders.</p>
        <Link to="/products" className="btn-gold text-white px-8 py-3 rounded-full font-bold">Start Shopping</Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">My Orders</h1>
      <div className="space-y-4">
        {orders.map(order => (
          <div key={order.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="p-4 md:p-5 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3 bg-gray-50">
              <div>
                <div className="font-bold text-gray-900">Order #{order.order_number || order.id}</div>
                <div className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${getStatusColor(order.status)}`}>
                  {order.status.replace('_', ' ')}
                </span>
                <div className="font-bold text-brand-700">Rs {parseFloat(order.total).toLocaleString()}</div>
              </div>
            </div>
            
            <div className="p-4 md:p-5 space-y-3">
              {order.items?.map(item => (
                <div key={item.id} className="flex items-center gap-3 text-sm">
                  <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden">
                    {item.image_url ? <img src={item.image_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-200"></div>}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">{item.product_name}</div>
                    <div className="text-xs text-gray-500">Qty: {item.quantity} × Rs {parseFloat(item.price).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>

            {order.tracking_number && <p className="px-5 py-3 text-sm">Tracking reference: {order.tracking_number}</p>}
            {order.estimated_delivery && <p className="px-5 text-sm pb-3">Estimated delivery: {order.estimated_delivery}</p>}
            {/* PAYMENT STATUS BAR */}
            {order.payment && (
              <div className="px-4 md:px-5 py-3 bg-gray-50 border-t border-gray-100 flex flex-wrap justify-between items-center gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Payment via</span>
                  <span className="font-bold text-gray-800 uppercase">{order.payment.method}</span>
                </div>
                <div>
                  {order.payment.status === 'awaiting_verification' && (
                    <span className="text-blue-600 font-bold flex items-center gap-1">⏳ Pending Verification</span>
                  )}
                  {order.payment.status === 'verified' && (
                    <span className="text-green-600 font-bold flex items-center gap-1">✅ Verified</span>
                  )}
                  {!['verified','awaiting_verification','pending'].includes(order.payment.status) && <span className="font-semibold capitalize">{order.payment.status.replaceAll('_',' ')}</span>}
                  {order.payment.status === 'pending' && (
                    <span className="text-amber-600 font-bold flex items-center gap-1">🕒 Pending</span>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
