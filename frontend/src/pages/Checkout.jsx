import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart, cartTotal } from '../store/cartStore'
import { useAuth } from '../store/authStore'
import api from '../api/axios'
import {useStoreSettings, money} from '../store/StoreProvider'

export default function Checkout() {
  const settings = useStoreSettings()
  const items = useCart((s) => s.items)
  const clear = useCart((s) => s.clear)
  const total = useCart(cartTotal)
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: user?.username || '',
    phone: user?.phone || '',
    address: user?.address || '',
    payment_method: 'cod',
    transaction_id: '',
    sender_number: '',
  })
  const paymentOptions = [['cod','Cash on delivery',settings.cod_enabled],['jazzcash','JazzCash',settings.jazzcash_number],['easypaisa','EasyPaisa',settings.easypaisa_number]].filter(x=>x[2])
  const shipping = total >= Number(settings.free_shipping_threshold) ? 0 : Number(settings.shipping_cost)
  useEffect(()=>{ if(paymentOptions.length && !paymentOptions.some(x=>x[0]===form.payment_method)) setForm(f=>({...f,payment_method:paymentOptions[0][0]})) },[settings.cod_enabled,settings.jazzcash_number,settings.easypaisa_number])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAuthenticated) navigate('/login', { state: { from: '/checkout' } })
    if (items.length === 0) navigate('/cart')
  }, [isAuthenticated, items.length, navigate])

  if (!isAuthenticated || items.length === 0) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.payment_method !== 'cod' && !form.transaction_id) {
      setError('Please enter your Transaction ID (TID).')
      return
    }

    setLoading(true)
    setError('')

    const payload = {
      ...form,
      items: items.map((i) => ({ product: i.id, quantity: i.quantity })),
    }

    try {
      const res = await api.post('/orders/', payload)
      clear()
      
      navigate('/orders')
    } catch (err) {
      console.error('Order Error:', err.response?.data)
      if (err.response?.status === 401) {
        setError('Authentication Failed: Please Log Out and Log In again.')
      } else if (err.response?.data?.detail) {
        setError(err.response.data.detail)
      } else if (err.response?.data) {
        setError(JSON.stringify(err.response.data))
      } else {
        setError('Failed to place order. Is the backend running?')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>

      {error && (
        <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded text-red-700 font-bold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
          <h2 className="text-lg font-bold">Delivery Info</h2>
          <input type="text" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required className="w-full border p-2 rounded" placeholder="Full Name" />
          <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required className="w-full border p-2 rounded" placeholder="Phone Number" />
          <textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} required className="w-full border p-2 rounded" placeholder="Full Address" rows="2" />
        </div>

        <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
          <h2 className="text-lg font-bold">Payment Method</h2>
          <select value={form.payment_method} onChange={e => setForm({...form, payment_method: e.target.value})} className="w-full border p-2 rounded">
            {paymentOptions.map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select>

          {form.payment_method !== 'cod' && (
            <div className="bg-amber-50 p-4 rounded text-sm text-amber-900 space-y-3">
              <p>Send <strong>Rs {money(total + shipping)}</strong> to the configured merchant account <strong>{form.payment_method==="jazzcash" ? settings.jazzcash_number : settings.easypaisa_number}</strong>. Your payment is manually reviewed; submission is not confirmation.</p>
              <input type="tel" value={form.sender_number} onChange={e => setForm({...form, sender_number: e.target.value})} className="w-full border p-2 rounded" placeholder="Your Account Number (03XX...)" />
              <input type="text" value={form.transaction_id} onChange={e => setForm({...form, transaction_id: e.target.value})} className="w-full border p-2 rounded" placeholder="Transaction ID (TID)" />
            </div>
          )}
        </div>

        {!paymentOptions.length && <p role="status">Checkout is temporarily unavailable.</p>}
        <button type="submit" disabled={loading || !paymentOptions.length} className="w-full bg-black text-white font-bold py-3 rounded hover:bg-gray-800 disabled:opacity-50">
          {loading ? 'Processing...' : `Place Order • Rs ${money(total + shipping)}`}
        </button>
      </form>
    </div>
  )
}
