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
      if (err.response?.status === 401 || err.response?.status === 403) {
        setError('Your session has expired or the request was rejected. Please sign in and try again.')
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
    <div className="market-shell market-page">
      <div className="market-page-heading"><div><h1>Checkout</h1><p>Delivery details and payment method</p></div></div>

      {error && (
        <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded text-red-700 font-bold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5">
        <div className="bg-white p-5 md:p-7 rounded-2xl border border-brand-100 space-y-4">
          <h2 className="text-lg font-bold">Delivery Info</h2>
          <input type="text" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required className="w-full border p-2 rounded" placeholder="Full name" aria-label="Full name" autoComplete="name" />
          <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required className="w-full border p-2 rounded" placeholder="Phone number" aria-label="Phone number" autoComplete="tel" />
          <textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} required className="w-full border p-2 rounded" placeholder="Full shipping address" aria-label="Full shipping address" autoComplete="street-address" rows="2" />
        </div>

        <div className="bg-white p-5 md:p-7 rounded-2xl border border-brand-100 space-y-4">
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

        </div>
        <aside className="bg-white p-5 md:p-7 rounded-2xl border border-brand-100 space-y-4 lg:sticky lg:top-40">
          <h2 className="text-lg font-bold">Order summary</h2>
          {items.map(i=><div key={i.id} className="flex justify-between gap-3 text-sm"><span>{i.name} × {i.quantity}</span><strong className="whitespace-nowrap">Rs {money(i.price*i.quantity)}</strong></div>)}
          <div className="border-t border-brand-100 pt-4 space-y-2 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><strong>Rs {money(total)}</strong></p>
            <p className="flex justify-between"><span>Shipping</span><strong>{shipping===0?'Free':'Rs '+money(shipping)}</strong></p>
            <p className="flex items-center justify-between border-t border-brand-100 pt-3 mt-3 text-lg"><strong>Total</strong><strong>Rs {money(total+shipping)}</strong></p>
          </div>
          <p className="text-xs text-ink-500">Final prices and availability are verified by the server before the order is placed.</p>
        {!paymentOptions.length && <p role="status">Checkout is temporarily unavailable.</p>}
        <button type="submit" disabled={loading || !paymentOptions.length} className="w-full hero-primary disabled:opacity-50">
          {loading ? 'Processing...' : `Place Order • Rs ${money(total + shipping)}`}
        </button>
        </aside>
      </form>
    </div>
  )
}
