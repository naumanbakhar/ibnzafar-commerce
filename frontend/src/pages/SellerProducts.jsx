import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function SellerProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/seller-products/')
      .then(r => setProducts(r.data.results || r.data))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleDeactivate = async (slug, name) => {
    if (!confirm(`Deactivate "${name}"? It will be hidden from buyers but order history is preserved.`)) return
    try {
      await api.delete(`/seller-products/${slug}/`)
      load()
    } catch (e) {
      alert('Failed: ' + (e.response?.data?.detail || 'Unknown error'))
    }
  }

  const handleReactivate = async (slug) => {
    try {
      await api.patch(`/seller-products/${slug}/`, {})
      load()
    } catch (e) {
      alert('Failed: ' + (e.response?.data?.detail || 'Unknown error'))
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-serif font-bold text-ink-900">My Products</h1>
          <p className="text-ink-500 text-sm">{products.length} product(s)</p>
        </div>
        <Link to="/seller/add-product" className="btn-gold text-white font-bold px-5 py-2.5 rounded-full">
          ➕ Add New
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-8 text-ink-500">Loading...</div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-brand-200 p-12 text-center">
          <div className="text-6xl mb-3">📦</div>
          <h3 className="font-serif font-bold text-ink-900 mb-2">No products yet</h3>
          <p className="text-ink-500 text-sm mb-4">Start by adding your first product.</p>
          <Link to="/seller/add-product" className="btn-gold text-white font-bold px-6 py-2.5 rounded-full inline-block">
            Add Your First Product
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-brand-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-cream-100 border-b border-brand-100">
                <tr className="text-left text-xs text-ink-600 uppercase">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Sold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id} className="border-b border-brand-50 hover:bg-cream-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-cream-100 rounded-lg overflow-hidden shrink-0">
                          {p.image_url ? <img src={p.image_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-brand-300">📦</div>}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink-900 truncate max-w-[200px]">{p.name}</div>
                          <div className="text-xs text-ink-500">{p.category_name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold">Rs {parseFloat(p.price).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-bold ${p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-amber-600' : 'text-green-600'}`}>{p.stock}</span>
                    </td>
                    <td className="px-4 py-3 text-sm">{p.sold_count}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {p.is_active ? 'Active' : 'Awaiting review / inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link to={`/product/${p.slug}`} className="text-xs text-brand-600 font-medium hover:underline">View</Link>
                      {p.is_active ? (
                        <button onClick={() => handleDeactivate(p.slug, p.name)} className="text-xs text-red-600 font-medium hover:underline">Deactivate</button>
                      ) : (
                        <button onClick={() => handleReactivate(p.slug)} className="text-xs text-green-600 font-medium hover:underline">Request review</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
