import {useStoreSettings,money} from '../store/StoreProvider'
import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../api/axios'
import { useCart } from '../store/cartStore'
import Loader from '../components/Loader'
import SEO from '../components/SEO'

export default function ProductDetail() {
  const settings=useStoreSettings()
  const { slug } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const addItem = useCart((s) => s.addItem)

  useEffect(() => {
    setLoading(true)
    api.get(`/products/${slug}/`)
      .then((res) => setProduct(res.data))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false))
  }, [slug])

  if (loading) return <Loader text="Loading product..." />

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <SEO title="Product not found" noindex />
        <h2 className="text-xl font-bold text-ink-900 mb-2">Product not found</h2>
        <Link to="/products" className="text-brand-600 font-medium">Back to products</Link>
      </div>
    )
  }

  const price = parseFloat(product.price)
  const discount = product.discount_price != null && product.discount_price !== "" ? parseFloat(product.discount_price) : null
  const final = discount ?? price
  const inStock = product.stock > 0
  const imageUrl = product.image_url || product.image

  const handleAdd = () => {
    if (!inStock) return
    addItem(product, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  const handleBuyNow = () => {
    if (!inStock) return
    addItem(product, qty)
    navigate('/cart')
  }

  return (
    <>
      <SEO
        title={product.meta_title || product.name}
        description={product.meta_description || product.short_description || product.description || `Buy ${product.name} online at Ibn E Zafar.`}
        image={imageUrl}
        type="product"
        product={product}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Products', url: '/products' },
          { name: product.category_name, url: `/category/${product.category_slug}` },
          { name: product.name, url: `/product/${product.slug}` },
        ]}
      />

      <div className="market-shell market-page">
        {/* Breadcrumb */}
        <nav className="text-xs md:text-sm text-ink-500 mb-6 flex flex-wrap gap-1 items-center">
          <Link to="/" className="hover:text-brand-600">Home</Link>
          <span className="mx-1 text-brand-300">/</span>
          <Link to="/products" className="hover:text-brand-600">Products</Link>
          <span className="mx-1 text-brand-300">/</span>
          <Link to={`/category/${product.category_slug}`} className="hover:text-brand-600">{product.category_name}</Link>
          <span className="mx-1 text-brand-300">/</span>
          <span className="text-ink-800 font-semibold truncate max-w-[200px]">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-6 md:gap-10">
          {/* Left: Image */}
          <div className="aspect-square bg-white rounded-2xl border border-brand-100 overflow-hidden">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
                fetchPriority="high"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-300">
                <svg className="w-24 h-24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              </div>
            )}
          </div>

          {/* Right: Details */}
          <div>
            <div className="text-xs text-brand-600 font-semibold uppercase tracking-wider mb-2">
              {product.category_name}
            </div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-ink-900 mb-4">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 mb-5 flex-wrap">
              <span className="text-2xl md:text-3xl font-bold text-brand-700">
                Rs {final.toLocaleString()}
              </span>
              {discount !== null && (
                <>
                  <span className="text-base text-ink-400 line-through">
                    Rs {price.toLocaleString()}
                  </span>
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                    -{Math.round((1 - discount / price) * 100)}%
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-4 mb-5 text-sm">
              <span className={`px-2.5 py-1 rounded-full font-semibold ${
                inStock ? 'bg-accent-100 text-accent-700' : 'bg-red-100 text-red-700'
              }`}>
                {inStock ? `In Stock (${product.stock})` : 'Out of Stock'}
              </span>
            </div>

            <p className="text-sm md:text-base text-ink-600 leading-relaxed mb-6">
              {product.description || 'No description available.'}
            </p>

            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm font-semibold text-ink-700">Quantity:</span>
              <div className="flex items-center border border-brand-200 rounded-lg overflow-hidden">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="w-9 h-9 flex items-center justify-center hover:bg-cream-100 text-lg"
                >
                  −
                </button>
                <span className="w-12 text-center font-semibold">{qty}</span>
                <button
                  onClick={() => setQty(qty + 1)}
                  className="w-9 h-9 flex items-center justify-center hover:bg-cream-100 text-lg"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <button
                onClick={handleAdd}
                disabled={!inStock}
                className={`flex-1 py-3 rounded-full font-bold transition shadow-md flex items-center justify-center gap-2 ${
                  added ? 'bg-accent-500 text-white' : 'btn-gold text-white disabled:bg-gray-300'
                }`}
              >
                {added ? '✓ Added to Cart' : 'Add to Cart'}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!inStock}
                className="flex-1 py-3 rounded-full font-bold bg-accent-500 hover:bg-accent-600 text-white transition shadow-md disabled:bg-gray-300"
              >
                Buy Now
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-5 border-t border-brand-100">
              {[
                { label: 'Free Delivery', sub: 'From Rs '+money(settings.free_shipping_threshold) },
                { label: 'Returns', sub: 'See store policy' },
                { label: 'Payment', sub: settings.cod_enabled ? 'Cash on delivery' : 'See checkout' },
              ].map((f, i) => (
                <div key={i} className="text-center">
                  <div className="text-xs font-bold text-ink-900">{f.label}</div>
                  <div className="text-[10px] text-ink-500">{f.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
