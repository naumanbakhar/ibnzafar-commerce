import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../store/cartStore'

export default function ProductCard({ product }) {
  const [added, setAdded] = useState(false)
  const addItem = useCart(s => s.addItem)
  const price = parseFloat(product.price)
  const discount = product.discount_price ? parseFloat(product.discount_price) : null
  const displayPrice = discount || price
  const discountPercent = discount ? Math.round((1 - discount / price) * 100) : 0
  const inStock = product.stock > 0

  const handleAdd = (e) => {
    e.preventDefault(); e.stopPropagation()
    if (!inStock) return
    addItem(product); setAdded(true); setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="group bg-white rounded-lg md:rounded-xl overflow-hidden border border-brand-100 card-hover flex flex-col w-full">
      <Link to={`/product/${product.slug}`} className="relative aspect-square bg-gradient-to-br from-cream-100 to-brand-50 overflow-hidden block">
        {(product.image_url || product.image) ? (
          <img
            src={product.image_url || product.image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            onError={(e) => {
              console.warn('Image failed to load:', e.target.src)
              e.target.style.display = 'none'
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-brand-300">
            <svg className="w-8 h-8 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
        )}
        {discount && (
          <span className="absolute top-1 left-1 md:top-1.5 md:left-1.5 bg-red-500 text-white text-[8px] md:text-[10px] font-bold px-1 md:px-1.5 py-0.5 rounded shadow">
            -{discountPercent}%
          </span>
        )}
        {!inStock && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <span className="bg-red-600 text-white text-[8px] md:text-xs font-bold px-1.5 md:px-2 py-0.5 md:py-1 rounded">
              OUT OF STOCK
            </span>
          </div>
        )}
      </Link>
      <div className="p-1.5 sm:p-2 md:p-2.5 flex-1 flex flex-col">
        <div className="text-[8px] sm:text-[9px] md:text-[10px] text-brand-600 font-semibold uppercase tracking-wider mb-0.5 truncate">
          {product.category_name}
        </div>
        <Link to={`/product/${product.slug}`}>
          <h3 className="text-[10px] sm:text-[11px] md:text-xs font-medium text-ink-800 line-clamp-2 mb-1 md:mb-1.5 min-h-[1.8rem] md:min-h-[2rem] flex-1 hover:text-brand-700 transition">
            {product.name}
          </h3>
        </Link>
        <div className="flex items-baseline gap-1 flex-wrap mb-1 md:mb-2">
          <span className="text-[11px] sm:text-xs md:text-sm font-serif font-bold text-brand-800">
            Rs {displayPrice.toLocaleString()}
          </span>
          {discount && (
            <span className="text-[8px] md:text-[10px] text-ink-400 line-through">
              Rs {price.toLocaleString()}
            </span>
          )}
        </div>
        <button
          onClick={handleAdd}
          disabled={!inStock}
          className={`w-full py-1 md:py-1.5 rounded-md text-[9px] sm:text-[10px] md:text-xs font-semibold transition flex items-center justify-center gap-1 ${
            !inStock
              ? 'bg-ink-200 text-ink-500 cursor-not-allowed'
              : added
              ? 'bg-green-600 text-white'
              : 'btn-gold text-white'
          }`}
        >
          {!inStock ? (
            'Out of Stock'
          ) : added ? (
            <>
              <svg className="w-2.5 h-2.5 md:w-3 md:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/>
              </svg>
              <span className="hidden sm:inline">Added</span>
              <span className="sm:hidden">✓</span>
            </>
          ) : (
            <>
              <svg className="w-2.5 h-2.5 md:w-3 md:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/>
              </svg>
              <span className="hidden sm:inline">Add to Cart</span>
              <span className="sm:hidden">Add</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
