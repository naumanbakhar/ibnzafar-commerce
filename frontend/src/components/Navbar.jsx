import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/authStore'
import { useCart, cartCount } from '../store/cartStore'
import api from '../api/axios'
import { useStoreSettings } from '../store/StoreProvider'
import StoreIcon from './StoreIcon'
import StoreLink from './StoreLink'

const list = response => {
  const data = response?.data?.results ?? response?.data
  return Array.isArray(data) ? data : []
}

function Brand({ name }) {
  return <Link to="/" className="market-brand" aria-label={name + ' home'}><span className="market-monogram">IZ</span><span>{name}</span></Link>
}

export default function Navbar() {
  const settings = useStoreSettings()
  const { user, isAuthenticated, isSeller, logout, authReady } = useAuth()
  const count = useCart(cartCount)
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const categoryRef = useRef(null)
  const menuButton = useRef(null)
  const categoryButton = useRef(null)
  useEffect(() => {
    let active = true
    Promise.allSettled([api.get('/navbar-items/'), api.get('/categories/')]).then(([nav, cats]) => {
      if (!active) return
      setItems(list(nav.value)); setCategories(list(cats.value))
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    setMobileOpen(false); setCategoriesOpen(false)
    setQuery(new URLSearchParams(location.search).get('search') || '')
  }, [location.pathname, location.search])
  useEffect(() => {
    const outside = e => { if (!categoryRef.current?.contains(e.target)) setCategoriesOpen(false) }
    const escape = e => {
      if (e.key === 'Escape') {
        if (categoriesOpen) {setCategoriesOpen(false); categoryButton.current?.focus()}
        if (mobileOpen) {setMobileOpen(false); menuButton.current?.focus()}
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {document.removeEventListener('pointerdown', outside);document.removeEventListener('keydown', escape)}
  }, [categoriesOpen, mobileOpen])

  const handleSearch = e => {
    e.preventDefault()
    const value = query.trim()
    navigate('/products' + (value ? '?search=' + encodeURIComponent(value) : ''))
  }
  const handleLogout = async () => {
    setLogoutError('')
    try {await logout(); navigate('/')} catch {setLogoutError('Could not sign out. Please try again.')}
  }
  const cmsItems = items.filter(i => !['/categories','/products','/','/become-seller','/orders'].includes(i.url))
  return (
    <header className="market-header">
      {settings.announcement && <div className="market-announcement">{settings.announcement}</div>}
      <div className="market-header-main market-shell">
        <button ref={menuButton} className="market-icon-button market-mobile-menu" onClick={() => { setMobileOpen(v => !v);setCategoriesOpen(false) }} aria-label={mobileOpen?'Close navigation':'Open navigation'} aria-expanded={mobileOpen} aria-controls="mobile-navigation"><StoreIcon name={mobileOpen?'close':'menu'}/></button>
        <Brand name={settings.store_name}/>
        <form role="search" className="market-search" onSubmit={handleSearch}>
          <StoreIcon name="search" size={21}/>
          <input aria-label="Search products" type="search" maxLength={160} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products and brands"/>
          <button type="submit">Search</button>
        </form>
        <div className="market-header-actions">
          <Link className="market-action market-account" to={isAuthenticated?'/buyer':'/login'} aria-label={isAuthenticated?'My account':'Sign in'}><StoreIcon name="user"/><span>{isAuthenticated?(user?.username || 'Account'): authReady?'Sign in':'Account'}</span></Link>
          <Link className="market-action market-cart" to="/cart" aria-label={'Shopping bag, '+count+' items'}><span className="market-cart-icon"><StoreIcon name="bag"/>{count>0&&<span className="market-count">{count>99?'99+':count}</span>}</span><span>Bag</span></Link>
        </div>
      </div>
      <nav className="market-navigation" aria-label="Main navigation">
        <div className="market-nav-inner market-shell" ref={categoryRef}>
          <button ref={categoryButton} className="market-category-toggle" aria-expanded={categoriesOpen} aria-controls="category-menu" onClick={()=>setCategoriesOpen(v=>!v)}><StoreIcon name="layout" size={18}/> Categories <StoreIcon name="chevron" size={14}/></button>
          <div className="market-nav-links">
            <NavLink to="/" end>Home</NavLink><NavLink to="/products">All products</NavLink>
            {cmsItems.map(item=><StoreLink key={item.id} to={item.url} newTab={item.open_in_new_tab}>{item.label}</StoreLink>)}
          </div>
          <div className="market-nav-secondary">{settings.allow_seller_applications&&<Link to={isSeller?'/seller':'/become-seller'}>{isSeller?'Seller dashboard':'Sell with us'}</Link>}<Link to="/contact">Help</Link></div>
          {categoriesOpen&&<div className="market-category-menu" id="category-menu">
            <div className="market-menu-heading"><strong>Shop by category</strong><Link to="/categories" onClick={()=>setCategoriesOpen(false)}>View all <StoreIcon name="arrow" size={16}/></Link></div>
            <div className="market-menu-grid">
              {categories.map(c=><div key={c.id}><Link className="market-menu-category" to={'/category/'+c.slug} onClick={()=>setCategoriesOpen(false)}>{c.image_url?<img src={c.image_url} alt="" loading="lazy"/>:<span className="market-menu-placeholder"><StoreIcon name="box"/></span>}<span>{c.name}<small>{c.product_count} {c.product_count===1?'product':'products'}</small></span></Link>
                {c.subcategories?.slice(0,5).map(sub=><Link className="market-subcategory" key={sub.id} to={'/category/'+sub.slug} onClick={()=>setCategoriesOpen(false)}>{sub.name}</Link>)}
              </div>)}
              {categories.length===0&&<p>Explore the full catalog.</p>}
            </div>
          </div>}
        </div>
      </nav>
      {mobileOpen&&<nav className="market-mobile-drawer" id="mobile-navigation" aria-label="Mobile navigation">
        <Link to="/">Home</Link><Link to="/products">All products</Link><Link to="/categories">Categories</Link><Link to="/contact">Help and support</Link>
        {isAuthenticated?<><Link to="/buyer">My account</Link><Link to="/orders">My orders</Link>{isSeller&&<Link to="/seller">Seller dashboard</Link>}<button type="button" onClick={handleLogout}>Sign out</button></>:<Link to="/login">Sign in / Register</Link>}
        {logoutError&&<p role="alert">{logoutError}</p>}
      </nav>}
    </header>
  )
}
