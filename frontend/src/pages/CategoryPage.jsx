import { useEffect, useState } from 'react'
import SEO from '../components/SEO'
import { useParams, Link } from 'react-router-dom'
import api from '../api/axios'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'

export default function CategoryPage() {
  const { slug } = useParams()
  const [products, setProducts] = useState([])
  const [category, setCategory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('-sold_count')
  const [error, setError] = useState('')
  const [allCategories, setAllCategories] = useState([])

  useEffect(() => {
    setLoading(true)
    setError('')

    Promise.all([
      api.get(`/category/${slug}/`).catch((err) => ({ error: err })),
      api.get(`/categories/`).catch(() => ({ data: { results: [] } })),
    ]).then(([catRes, catsRes]) => {
      setAllCategories(catsRes.data?.results || catsRes.data || [])

      if (catRes.error) {
        setError(`Category "${slug}" not found`)
        setLoading(false)
        return
      }

      // The /category/:slug/ endpoint returns { category, products, count }
      setCategory(catRes.data.category)
      setProducts(catRes.data.products || [])
      setLoading(false)
    })
  }, [slug])

  // Re-sort products client-side when sort changes
  const sortedProducts = [...products].sort((a, b) => {
    const aVal = parseFloat(a.discount_price || a.price)
    const bVal = parseFloat(b.discount_price || b.price)
    switch (sort) {
      case 'price': return aVal - bVal
      case '-price': return bVal - aVal
      case '-created_at': return new Date(b.created_at) - new Date(a.created_at)
      case '-rating': return (b.rating || 0) - (a.rating || 0)
      case '-sold_count':
      default: return (b.sold_count || 0) - (a.sold_count || 0)
    }
  })

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 mx-auto bg-brand-50 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <h2 className="text-xl font-serif font-bold text-ink-900 mb-2">{error}</h2>
        <p className="text-ink-500 text-sm mb-6">The category you're looking for doesn't exist.</p>

        {allCategories.length > 0 && (
          <div className="mb-6">
            <p className="text-sm text-ink-500 mb-3">Available categories:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {allCategories.map(c => (
                <Link key={c.id} to={`/category/${c.slug}`}
                  className="px-4 py-2 bg-cream-100 hover:bg-brand-100 text-ink-700 rounded-full text-sm font-medium transition">
                  {c.name} ({c.product_count})
                </Link>
              ))}
            </div>
          </div>
        )}

        <Link to="/products" className="btn-gold inline-block text-white px-6 py-2 rounded-full font-semibold">Browse All Products</Link>
      </div>
    )
  }

  return (
    <>
    <SEO
      title={category ? `${category.name} — Shop Online at Ibn E Zafar` : 'Category'}
      description={category ? `Browse ${category.name} products at Ibn E Zafar. ${category.product_count} products available. Cash on delivery in Pakistan.` : ''}
      image={category?.image_url}
      breadcrumbs={category ? [
        { name: 'Home', url: '/' },
        { name: 'Categories', url: '/categories' },
        { name: category.name, url: `/category/${category.slug}` },
      ] : null}
    />
    <div className="max-w-[1440px] mx-auto px-4 py-6 md:py-10">
      {/* Breadcrumb */}
      <nav className="text-xs md:text-sm text-ink-500 mb-4 md:mb-6 flex items-center flex-wrap gap-1">
        <Link to="/" className="hover:text-brand-700 transition">Home</Link>
        <span className="mx-1 text-brand-300">/</span>
        <Link to="/products" className="hover:text-brand-700 transition">Products</Link>
        <span className="mx-1 text-brand-300">/</span>
        <span className="text-ink-800 font-semibold capitalize">{category?.name || slug}</span>
      </nav>

      {/* Category header */}
      <div className="bg-warm-gradient rounded-2xl p-6 md:p-10 text-cream-100 mb-6 md:mb-8 shadow-warm-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-accent-500/20 rounded-full blur-3xl"></div>
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-4xl font-serif font-bold mb-2 capitalize text-accent-400">{category?.name || slug}</h1>
            <p className="text-cream-200 text-sm md:text-base max-w-2xl">
              {category?.description || `Explore our premium collection of ${slug}`}
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-xl px-4 py-3 text-center border border-accent-500/30">
            <div className="text-2xl md:text-3xl font-bold text-accent-400">{products.length}</div>
            <div className="text-xs text-cream-200">Products</div>
          </div>
        </div>
      </div>

      {/* Sort bar */}
      <div className="flex items-center justify-between mb-4 md:mb-6 flex-wrap gap-3">
        <div className="text-sm text-ink-600">
          Showing <strong className="text-ink-900">{products.length}</strong> products
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-ink-600 hidden sm:block">Sort by:</label>
          <select value={sort} onChange={(e) => setSort(e.target.value)}
            className="text-sm border border-brand-200 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-500 bg-white text-ink-800">
            <option value="-sold_count">Most Popular</option>
            <option value="-created_at">Newest First</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="-rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Products */}
      {loading ? (
        <Loader text="Loading products..." />
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-brand-200 px-4">
          <div className="w-20 h-20 mx-auto bg-cream-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-10 h-10 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
            </svg>
          </div>
          <h3 className="text-lg font-serif font-semibold text-ink-800 mb-2">No products in this category</h3>
          <p className="text-ink-500 text-sm mb-2 max-w-md mx-auto">
            This category is currently empty. Add products via the admin panel — they'll appear here automatically.
          </p>
          <p className="text-xs text-brand-500 mb-6">
            💡 <strong>Tip:</strong> Make sure the product's category is set to <strong>"{category?.name}"</strong> and <strong>"Is active"</strong> is checked.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a href="/admin/products/product/add/" target="_blank" rel="noreferrer"
              className="btn-gold text-white px-6 py-2 rounded-full text-sm font-semibold">
              Add Product in Admin
            </a>
            <a href="/admin/products/product/" target="_blank" rel="noreferrer"
              className="border-2 border-brand-700 text-brand-800 px-6 py-2 rounded-full text-sm font-semibold hover:bg-brand-700 hover:text-white transition">
              Manage Products
            </a>
          </div>

          {/* Other categories */}
          {allCategories.length > 0 && (
            <div className="mt-10 pt-6 border-t border-brand-100">
              <p className="text-sm text-ink-500 mb-3">Browse other categories:</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {allCategories.filter(c => c.slug !== slug).map(c => (
                  <Link key={c.id} to={`/category/${c.slug}`}
                    className="px-4 py-2 bg-cream-100 hover:bg-brand-100 text-ink-700 rounded-full text-sm font-medium transition">
                    {c.name} ({c.product_count})
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
          {sortedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  )
    </>
  )
}
