import {useStoreSettings,money} from '../store/StoreProvider'
import { Link, useNavigate } from 'react-router-dom'
import { useCart, cartTotal } from '../store/cartStore'
import { useAuth } from '../store/authStore'

export default function Cart() {
  const items = useCart((s) => s.items)
  const updateQty = useCart((s) => s.updateQty)
  const removeItem = useCart((s) => s.removeItem)
  const clear = useCart((s) => s.clear)
  const total = useCart(cartTotal)
  const isAuth = useAuth((s) => s.isAuthenticated)
  const navigate = useNavigate()

  const settings = useStoreSettings()
  const shipping = total >= Number(settings.free_shipping_threshold) ? 0 : Number(settings.shipping_cost)
  const grand = total + shipping

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 md:py-24 text-center">
        <div className="w-20 h-20 md:w-24 md:h-24 mx-auto bg-brand-50 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 md:w-12 md:h-12 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
          </svg>
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-ink-900 mb-2">Your cart is empty</h2>
        <p className="text-ink-500 text-sm md:text-base mb-8">Looks like you haven't added anything yet.</p>
        <Link to="/products" className="inline-block bg-brand-600 hover:bg-brand-700 text-white font-semibold px-8 py-3 rounded-full transition">
          Start Shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="market-shell market-page">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink-900">Shopping bag</h1>
        <button onClick={clear} className="text-sm text-red-600 hover:text-red-700 font-medium">Clear all</button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-xl border border-brand-100 p-3 md:p-4 flex gap-3 md:gap-4">
              <Link to={`/product/${item.slug}`} className="w-20 h-20 md:w-24 md:h-24 bg-cream-100 rounded-lg overflow-hidden shrink-0">
                {item.image ? (
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  </div>
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-brand-600 font-semibold uppercase tracking-wide">{item.category}</div>
                <Link to={`/product/${item.slug}`}>
                  <h3 className="text-sm md:text-base font-medium text-ink-800 hover:text-brand-600 line-clamp-2">{item.name}</h3>
                </Link>
                <div className="text-sm md:text-base font-bold text-brand-700 mt-1">Rs {item.price.toLocaleString()}</div>
                <div className="flex items-center justify-between mt-2 md:mt-3">
                  <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                    <button aria-label={"Decrease quantity of "+item.name} disabled={item.quantity<=1} onClick={() => updateQty(item.id, item.quantity - 1)} className="w-10 h-11 flex items-center justify-center hover:bg-cream-200 text-ink-600">−</button>
                    <span className="w-8 md:w-10 text-center text-sm font-semibold">{item.quantity}</span>
                    <button aria-label={"Increase quantity of "+item.name} disabled={item.quantity>=Math.min(item.stock??100,100)} onClick={() => updateQty(item.id, item.quantity + 1)} className="w-10 h-11 flex items-center justify-center hover:bg-cream-200 text-ink-600">+</button>
                  </div>
                  <button aria-label={"Remove "+item.name} onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-700 text-sm font-medium flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"/></svg>
                    <span className="hidden sm:inline">Remove</span>
                  </button>
                </div>
              </div>
              <div className="hidden md:flex flex-col items-end justify-center">
                <div className="text-xs text-ink-500">Subtotal</div>
                <div className="font-bold text-ink-900">Rs {(item.price * item.quantity).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-brand-100 p-5 lg:sticky lg:top-40">
            <h2 className="text-lg font-bold text-ink-900 mb-4">Order Summary</h2>
            <div className="space-y-2.5 text-sm border-b border-brand-100 pb-4 mb-4">
              <div className="flex justify-between"><span className="text-ink-600">Subtotal</span><span className="font-medium">Rs {total.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-ink-600">Shipping</span><span className="font-medium">{shipping === 0 ? <span className="text-accent-600">FREE</span> : `Rs ${shipping}`}</span></div>
              {shipping > 0 && <div className="text-xs text-ink-500 bg-cream-100 p-2 rounded">Add Rs {(Number(settings.free_shipping_threshold) - total).toLocaleString()} more for FREE delivery</div>}
            </div>
            <div className="flex justify-between items-baseline mb-5">
              <span className="font-bold text-ink-900">Total</span>
              <span className="text-xl md:text-2xl font-bold text-brand-700">Rs {grand.toLocaleString()}</span>
            </div>
            <button
              onClick={() => navigate(isAuth ? '/checkout' : '/login', { state: { from: '/checkout' } })}
              className="w-full hero-primary"
            >
              {isAuth ? 'Proceed to Checkout' : 'Login to Checkout'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
            </button>
            <Link to="/products" className="block text-center mt-3 text-sm text-brand-600 hover:text-brand-700 font-medium">Continue Shopping</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
