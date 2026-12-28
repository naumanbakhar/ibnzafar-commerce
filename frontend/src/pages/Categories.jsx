import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import Loader from '../components/Loader'

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    api.get('/categories/')
      .then(r => {
        const data = r.data.results || r.data || []
        setCategories(Array.isArray(data) ? data : [])
      })
      .catch(() => setError('Could not load categories'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="w-full max-w-[1200px] mx-auto px-3 sm:px-4 py-6 md:py-8">
      {/* Header */}
      <div className="mb-5 md:mb-6">
        <h1 className="text-xl md:text-2xl font-serif font-bold text-ink-900">
          All Categories
        </h1>
        <p className="text-ink-500 text-xs md:text-sm mt-1">
          {categories.length} {categories.length === 1 ? 'category' : 'categories'} · Click any to browse products
        </p>
      </div>

      {loading ? (
        <Loader text="Loading categories..." />
      ) : error ? (
        <div className="text-center py-12 bg-red-50 rounded-2xl border border-red-200">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-brand-200">
          <div className="text-4xl mb-2">🗂️</div>
          <p className="text-ink-500 text-sm mb-3">No categories yet</p>
          <a
            href="/admin/products/category/add/"
            target="_blank"
            rel="noreferrer"
            className="btn-gold inline-block text-white px-5 py-2 rounded-full text-xs font-semibold"
          >
            Add Category
          </a>
        </div>
      ) : (
        <div className="bg-white rounded-xl md:rounded-2xl border border-brand-100 overflow-hidden divide-y divide-brand-100">
          {categories.map(cat => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group flex items-center gap-3 md:gap-4 p-3 md:p-4 hover:bg-cream-100 transition-colors"
            >
              {/* Small thumbnail */}
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-lg md:rounded-xl overflow-hidden bg-gradient-to-br from-brand-600 to-brand-900 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                {cat.image_url ? (
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => { e.target.style.display = 'none' }}
                  />
                ) : (
                  <span className="text-white text-lg md:text-xl font-bold">{cat.name[0]}</span>
                )}
              </div>

              {/* Name + subcategory chips */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif font-bold text-ink-900 text-sm md:text-base group-hover:text-brand-700 transition truncate">
                    {cat.name}
                  </h3>
                  <span className="text-[11px] md:text-xs text-ink-500 shrink-0">
                    {cat.product_count} {cat.product_count === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Subcategories as text chips */}
                {cat.subcategories && cat.subcategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {cat.subcategories.slice(0, 6).map(sub => (
                      <span
                        key={sub.id}
                        className="text-[10px] md:text-[11px] bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full"
                      >
                        {sub.name}
                      </span>
                    ))}
                    {cat.subcategories.length > 6 && (
                      <span className="text-[10px] md:text-[11px] text-brand-600 px-2 py-0.5">
                        +{cat.subcategories.length - 6} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Arrow */}
              <svg className="w-4 h-4 md:w-5 md:h-5 text-ink-400 group-hover:text-brand-700 group-hover:translate-x-1 transition-all shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
