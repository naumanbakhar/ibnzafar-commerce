import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()

  const search = params.get('search') || ''
  const categorySlug = params.get('category') || ''
  const sort = params.get('ordering') || '-sold_count'

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const qs = new URLSearchParams()
        if (search) qs.set('search', search)
        if (categorySlug) qs.set('category_slug', categorySlug)
        qs.set('ordering', sort)
        qs.set('page_size', '100')

        const r = await api.get(`/products/?${qs.toString()}`)
        console.log('[Products] response:', r.data)

        let list = []
        if (r.data && Array.isArray(r.data.results)) {
          list = r.data.results
        } else if (Array.isArray(r.data)) {
          list = r.data
        }

        setProducts(list)
      } catch (e) {
        console.error('[Products] failed:', e?.response?.status, e?.message)
        setError(
          e?.response?.status === 401
            ? 'Authentication error — backend permissions issue.'
            : 'Could not load products. Is the backend running?'
        )
        setProducts([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [search, categorySlug, sort])

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-4 py-4 md:py-8">
      <div className="mb-4">
        <h1 className="text-xl md:text-2xl font-serif font-bold text-ink-900 mb-1">
          {search ? `Search: "${search}"` : categorySlug ? `Category: ${categorySlug}` : 'All Products'}
        </h1>
        {!loading && !error && (
          <p className="text-xs text-ink-500">{products.length} product(s)</p>
        )}
      </div>

      {/* Sort + filter bar */}
      <div className="mb-4 flex flex-wrap gap-2 items-center">
        <select
          value={sort}
          onChange={e => updateFilter('ordering', e.target.value)}
          className="text-xs border border-brand-200 rounded-lg px-3 py-2 bg-white"
        >
          <option value="-sold_count">🔥 Top Selling</option>
          <option value="-views_count">⚡ Trending</option>
          <option value="-created_at">🆕 Newest</option>
          <option value="price">💰 Price: Low → High</option>
          <option value="-price">💎 Price: High → Low</option>
        </select>
        {(search || categorySlug) && (
          <button
            onClick={() => setParams({})}
            className="text-xs text-red-600 font-semibold px-3 py-2"
          >
            ✕ Clear Filters
          </button>
        )}
      </div>

      {/* Products */}
      {loading ? (
        <Loader />
      ) : error ? (
        <div className="text-center py-16 bg-red-50 rounded-2xl border border-red-200">
          <div className="text-5xl mb-3">⚠️</div>
          <h3 className="text-sm md:text-lg font-semibold text-red-800 mb-2">Could not load products</h3>
          <p className="text-red-700 text-xs md:text-sm mb-4">{error}</p>
          <a
            href="/admin/products/companyproduct/"
            target="_blank"
            rel="noreferrer"
            className="btn-gold inline-block text-white px-6 py-2 rounded-full text-xs md:text-sm font-semibold"
          >
            Open Django Admin
          </a>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-brand-200">
          <div className="text-5xl mb-3">🔍</div>
          <h3 className="text-sm md:text-lg font-serif font-semibold text-ink-800 mb-2">No products found</h3>
          <p className="text-ink-500 text-xs md:text-sm mb-4">
            {search || categorySlug ? 'Try different filters' : 'Add products via Django admin'}
          </p>
          <a
            href="/admin/products/companyproduct/add/"
            target="_blank"
            rel="noreferrer"
            className="btn-gold inline-block text-white px-6 py-2 rounded-full text-xs md:text-sm font-semibold"
          >
            Add Product
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 gap-2 sm:gap-2.5 md:gap-3">
          {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  )
}
