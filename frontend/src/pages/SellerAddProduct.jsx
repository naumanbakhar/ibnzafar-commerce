import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'

const EMPTY = {
  name: '', category: '', price: '', discount_price: '',
  stock: '10', description: '', short_description: '',
}

export default function SellerAddProduct() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [imageFile, setImageFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    api.get('/categories/').then(r => setCategories(r.data.results || r.data)).catch(() => {})
  }, [])

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    setLoading(true)

    try {
      const fd = new FormData()
      fd.append('name', form.name)
      fd.append('category', form.category)
      fd.append('price', form.price)
      if (form.discount_price) fd.append('discount_price', form.discount_price)
      fd.append('stock', form.stock)
      fd.append('description', form.description)
      fd.append('short_description', form.short_description)
      if (imageFile) fd.append('image', imageFile)

      await api.post('/seller-products/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setSuccess(true)
      setForm(EMPTY)
      setImageFile(null)
      setTimeout(() => navigate('/seller/products'), 1200)
    } catch (e) {
      const data = e.response?.data
      if (data && typeof data === 'object') {
        setError(Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(' | '))
      } else {
        setError(String(data) || 'Failed to create product')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-serif font-bold text-ink-900 mb-6">Add New Product</h1>

      {error && <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">{error}</div>}
      {success && <div className="mb-4 bg-green-50 border-l-4 border-green-500 text-green-700 p-3 rounded text-sm">Product submitted for administrator review.</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-brand-100 p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Product Name *</label>
          <input type="text" value={form.name} onChange={e => update('name', e.target.value)} required
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Category *</label>
          <select value={form.category} onChange={e => update('category', e.target.value)} required
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500">
            <option value="">Select category</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-1.5">Price (Rs) *</label>
            <input type="number" value={form.price} onChange={e => update('price', e.target.value)} required min="1" step="0.01"
              className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink-700 mb-1.5">Discount Price</label>
            <input type="number" value={form.discount_price} onChange={e => update('discount_price', e.target.value)} min="0" step="0.01"
              className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500"
              placeholder="Optional" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Stock *</label>
          <input type="number" value={form.stock} onChange={e => update('stock', e.target.value)} required min="0"
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Product Image</label>
          <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0] || null)}
            className="w-full text-sm file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-brand-100 file:text-brand-800 file:font-semibold hover:file:bg-brand-200" />
          {imageFile && <p className="text-xs text-ink-500 mt-1">Selected: {imageFile.name}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Short Description</label>
          <input type="text" value={form.short_description} onChange={e => update('short_description', e.target.value)}
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500"
            placeholder="Brief summary (max 300 chars)" maxLength="300" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink-700 mb-1.5">Full Description</label>
          <textarea value={form.description} onChange={e => update('description', e.target.value)} rows="5"
            className="w-full px-4 py-2.5 border border-brand-200 rounded-lg focus:ring-2 focus:ring-brand-500" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full btn-gold text-white font-bold py-3 rounded-lg shadow-md disabled:opacity-60">
          {loading ? 'Creating...' : '✅ Create Product'}
        </button>
      </form>
    </div>
  )
}
