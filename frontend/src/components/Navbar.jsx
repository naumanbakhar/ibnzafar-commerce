import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authStore'
import { useCart, cartCount } from '../store/cartStore'
import api from '../api/axios'
import {useStoreSettings} from '../store/StoreProvider'

export default function Navbar() {
  const settings = useStoreSettings()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [navbarItems, setNavbarItems] = useState([])
  const [categories, setCategories] = useState([])
  const [loadingNav, setLoadingNav] = useState(true)

  const location = useLocation()
  const navigate = useNavigate()
  const searchInputRef = useRef(null)
  const categoriesRef = useRef(null)

  const { user, isAuthenticated, isSeller, logout } = useAuth()
  const count = useCart(cartCount)

  useEffect(() => {
    setLoadingNav(true)
    Promise.all([
      api.get('/navbar-items/').catch(() => ({ data: [] })),
      api.get('/categories/').catch(() => ({ data: [] })),
    ]).then(([navRes, catRes]) => {
      const navData = navRes.data.results || navRes.data || []
      const catData = catRes.data.results || catRes.data || []
      setNavbarItems(Array.isArray(navData) ? navData : [])
      setCategories(Array.isArray(catData) ? catData : [])
    }).finally(() => setLoadingNav(false))
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
    setCategoriesOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50)
    }
  }, [searchOpen])

  useEffect(() => {
    const onClick = (e) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target)) {
        setCategoriesOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const handleSearch = (e) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/products?search=${encodeURIComponent(query.trim())}`)
      setSearchOpen(false)
    }
  }

  const isCategoriesItem = (item) => {
    const url = (item.url || '').toLowerCase()
    const label = (item.label || '').toLowerCase()
    return url === '/categories' || label === 'categories'
  }

  return (
    <header className="sticky top-0 z-40 bg-cream-50 border-b border-brand-100 shadow-sm">
      {/* MOBILE NAV */}
      <div className="md:hidden flex items-center justify-between h-14 px-3">
        <button onClick={() => { setMobileOpen(!mobileOpen); setSearchOpen(false) }} className="p-2 -ml-2 text-ink-800 rounded-lg">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mobileOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}/>
          </svg>
        </button>
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-brand-700 to-brand-900 rounded-lg flex items-center justify-center text-accent-400 font-serif font-bold text-sm">IZ</div>
          <span className="font-serif font-bold text-ink-900 text-base">{settings.store_name}</span>
        </Link>
        <div className="flex items-center gap-1">
          <button onClick={() => { setSearchOpen(!searchOpen); setMobileOpen(false) }} className="p-2 text-ink-800 rounded-lg">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </button>
          <Link to="/cart" className="relative p-2 -mr-2 text-ink-800 rounded-lg">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            {count > 0 && <span className="absolute top-0.5 right-0.5 bg-accent-500 text-white text-[9px] min-w-[16px] h-4 rounded-full flex items-center justify-center font-bold px-1">{count > 99 ? '99+' : count}</span>}
          </Link>
        </div>
      </div>

      {/* Mobile search slide */}
      <div className={`md:hidden transition-all duration-200 overflow-hidden ${searchOpen ? 'max-h-20 border-b border-brand-100' : 'max-h-0'}`}>
        <form onSubmit={handleSearch} className="px-3 py-2">
          <div className="relative flex items-center">
            <input ref={searchInputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products, brands..." className="w-full h-10 pl-10 pr-20 bg-white border border-brand-200 rounded-full focus:outline-none text-sm" />
            <svg className="w-4 h-4 absolute left-3.5 top-3 text-brand-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            {query && <button type="button" onClick={() => setQuery('')} className="absolute right-14 top-2.5 text-ink-400 text-xs px-2">Clear</button>}
            <button type="submit" className="absolute right-1 top-1 w-8 h-8 btn-gold text-white rounded-full flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            </button>
          </div>
        </form>
      </div>

      {/* DESKTOP NAV */}
      <nav className="hidden md:block max-w-[1440px] mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 bg-gradient-to-br from-brand-700 to-brand-900 rounded-xl flex items-center justify-center text-accent-400 font-serif font-bold text-lg">IZ</div>
            <div>
              <div className="text-lg font-serif font-bold text-ink-900 leading-tight">{settings.store_name}</div>
              <div className="text-[10px] text-brand-600 tracking-widest uppercase">Since 2020</div>
            </div>
          </Link>
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
            <div className="flex items-center w-full h-10 px-4 bg-white border border-brand-200 rounded-full focus-within:border-brand-500 transition-colors">
              <svg className="w-4 h-4 text-brand-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search for premium products..." className="flex-1 min-w-0 h-full bg-transparent border-0 pl-3 focus:outline-none text-sm" />
              <button type="submit" className="compact-btn shrink-0 btn-gold text-white rounded-full flex items-center justify-center" style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px', padding: 0 }}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              </button>
            </div>
          </form>
          <div className="flex items-center gap-2 ml-auto">
            {isAuthenticated ? (
              <Link to="/buyer" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-cream-200 transition">
                <div className="w-7 h-7 bg-brand-600 text-accent-400 rounded-full flex items-center justify-center text-xs font-bold">{user?.username?.[0]?.toUpperCase() || 'U'}</div>
                <span className="text-sm font-medium text-ink-800">{user?.username}</span>
              </Link>
            ) : (
              <Link to="/login" className="btn-gold text-white px-4 py-2 rounded-full text-sm font-semibold">Login</Link>
            )}
            <Link to="/cart" className="relative p-2 rounded-lg hover:bg-cream-200 transition">
              <svg className="w-6 h-6 text-ink-800" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
              {count > 0 && <span className="absolute -top-0.5 -right-0.5 bg-accent-500 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center font-bold">{count > 99 ? '99+' : count}</span>}
            </Link>
          </div>
        </div>
      </nav>

      {/* CATEGORY BAR & MEGA MENU */}
      <div className="border-t border-brand-100 bg-cream-100 relative" ref={categoriesRef}>
        <div className="max-w-[1440px] mx-auto flex items-center gap-1 overflow-x-auto no-scrollbar px-2 md:px-4">
          {loadingNav ? (
            <span className="text-[10px] md:text-xs text-brand-400 px-3 py-2.5">Loading...</span>
          ) : navbarItems.length === 0 ? (
            <span className="text-[10px] md:text-xs text-brand-400 px-3 py-2.5">No items</span>
          ) : (
            navbarItems.map((item, idx) => {
              const isFirst = idx === 0
              const baseClasses = isFirst ? 'text-[11px] md:text-xs font-bold text-brand-800 uppercase border-r border-brand-200 hover:bg-white' : 'text-[12px] md:text-sm text-ink-700 hover:text-brand-700 hover:bg-white'
              if (isCategoriesItem(item)) {
                return (
                  <button key={item.id} onClick={() => setCategoriesOpen(!categoriesOpen)} className={`whitespace-nowrap px-3 py-2 md:py-2.5 transition rounded flex items-center gap-1 ${baseClasses} ${categoriesOpen ? 'bg-white' : ''}`}>
                    {item.icon && <span>{item.icon}</span>}
                    {item.label}
                    <svg className={`w-3 h-3 ml-1 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7"/></svg>
                  </button>
                )
              }
              return (
                <Link key={item.id} to={item.url || '/products'} target={item.open_in_new_tab ? '_blank' : undefined} rel={item.open_in_new_tab ? 'noopener noreferrer' : undefined} className={`whitespace-nowrap px-3 py-2 md:py-2.5 transition rounded flex items-center gap-1 ${baseClasses}`}>
                  {item.icon && <span>{item.icon}</span>}
                  {item.label}
                </Link>
              )
            })
          )}
        </div>

        {/* ADVANCED MEGA MENU DROPDOWN */}
        {categoriesOpen && (
          <div className="absolute left-0 right-0 top-full z-50 bg-white shadow-2xl border-t border-brand-100 max-h-[80vh] overflow-y-auto">
            <div className="max-w-[1440px] mx-auto px-4 py-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-ink-900 uppercase tracking-wider">Shop by Category</h3>
                <Link to="/categories" onClick={() => setCategoriesOpen(false)} className="text-xs text-brand-600 font-medium hover:underline">View All Categories →</Link>
              </div>
              <div className="grid grid-cols-3 xl:grid-cols-4 gap-6">
                {categories.map(cat => (
                  <div key={cat.id} className="group">
                    <Link to={`/category/${cat.slug}`} onClick={() => setCategoriesOpen(false)} className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-600 to-brand-900 flex items-center justify-center overflow-hidden shrink-0 group-hover:scale-105 transition">
                        {cat.image_url ? <img src={cat.image_url} alt="" className="w-full h-full object-cover" /> : <span className="text-white text-sm font-bold">{cat.name[0]}</span>}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-ink-900 group-hover:text-brand-700 transition">{cat.name}</div>
                        <div className="text-[10px] text-ink-500">{cat.product_count} products</div>
                      </div>
                    </Link>
                    {cat.subcategories && cat.subcategories.length > 0 && (
                      <ul className="ml-15 space-y-1">
                        {cat.subcategories.slice(0, 5).map(sub => (
                          <li key={sub.id}>
                            <Link to={`/category/${sub.slug}`} onClick={() => setCategoriesOpen(false)} className="text-xs text-ink-600 hover:text-brand-700 transition block py-0.5">{sub.name}</Link>
                          </li>
                        ))}
                        {cat.subcategories.length > 5 && (
                          <li><Link to={`/category/${cat.slug}`} onClick={() => setCategoriesOpen(false)} className="text-xs text-brand-600 font-medium hover:underline">+{cat.subcategories.length - 5} more</Link></li>
                        )}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 pt-4 border-t border-brand-100 text-center">
                <Link to="/categories" onClick={() => setCategoriesOpen(false)} className="btn-gold text-white inline-block px-8 py-2.5 rounded-full text-sm font-semibold">Explore All Categories →</Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="md:hidden border-t border-brand-100 bg-cream-50 shadow-lg max-h-[calc(100vh-140px)] overflow-y-auto">
          <div className="px-3 py-3 space-y-1">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3 pb-3 mb-2 border-b border-brand-100">
                  <div className="w-10 h-10 bg-gradient-to-br from-brand-600 to-brand-800 text-accent-400 rounded-full flex items-center justify-center font-bold">{user?.username?.[0]?.toUpperCase() || 'U'}</div>
                  <div><div className="font-semibold text-ink-900 text-sm truncate">{user?.username}</div><div className="text-xs text-brand-500 truncate">{user?.email}</div></div>
                </div>
                <Link to="/buyer" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">📊 Dashboard</Link>
                {isSeller && <Link to="/seller" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">🏪 Seller Panel</Link>}
                <Link to="/orders" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">📦 My Orders</Link>
                <Link to="/cart" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">🛒 Cart ({count})</Link>
                <button onClick={handleLogout} className="block w-full text-left py-2.5 text-red-600 font-medium text-sm">Logout</button>
              </>
            ) : (
              <>
                <Link to="/" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">🏠 Home</Link>
                <Link to="/products" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">🛍️ All Products</Link>
                <Link to="/categories" className="block py-2.5 text-ink-700 font-medium border-b border-brand-50 text-sm">🗂️ Categories</Link>
                <Link to="/login" className="block btn-gold text-white text-center py-3 rounded-full font-semibold mt-2 text-sm">Login / Register</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
