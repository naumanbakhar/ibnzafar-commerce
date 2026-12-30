import { useState, useEffect } from 'react'
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../store/authStore'
import Navbar from './Navbar'
import Footer from './Footer'


export default function DashboardLayout({ type = 'buyer' }) {
  const { user, logout, isSeller } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const buyerLinks = [
    { to: '/buyer', icon: '📊', label: 'Overview' },
    { to: '/buyer/orders', icon: '📦', label: 'My Orders' },
    { to: '/buyer/profile', icon: '👤', label: 'Profile' },
    { to: '/cart', icon: '🛒', label: 'My Cart' },
  ]

  const sellerLinks = [
    { to: '/seller', icon: '📊', label: 'Overview' },
    { to: '/seller/products', icon: '🛍️', label: 'My Products' },
    { to: '/seller/orders', icon: '📥', label: 'Orders' },
    { to: '/seller/add-product', icon: '➕', label: 'Add Product' },
  ]

  const links = type === 'seller' ? sellerLinks : buyerLinks

  const [logoutError, setLogoutError] = useState('')
  const handleLogout = async () => {
    try {await logout(); navigate('/')} catch {setLogoutError('Could not sign out. Please try again.')}
  }

  const Sidebar = ({ mobile = false }) => (
    <>
      <div className="p-4 sm:p-5 border-b border-brand-900/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-brand-600 to-brand-900 rounded-xl flex items-center justify-center text-accent-400 font-serif font-bold text-base sm:text-lg">
            IZ
          </div>
          <div>
            <div className="text-xs sm:text-sm font-serif font-bold text-accent-400">
              {type === 'seller' ? 'Seller Panel' : 'My Account'}
            </div>
            <div className="text-[10px] text-brand-400 truncate max-w-[120px]">{user?.username}</div>
          </div>
        </div>
        {mobile && (
          <button onClick={() => setMobileOpen(false)} className="text-cream-200 p-1">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        )}
      </div>

      <nav className="p-2 sm:p-3 space-y-1">
        {links.map((link) => (
          <Link key={link.to} to={link.to}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm transition ${
              location.pathname === link.to
                ? 'bg-brand-700 text-white'
                : 'hover:bg-ink-800 text-cream-200'
            }`}>
            <span className="text-base sm:text-lg">{link.icon}</span>
            <span>{link.label}</span>
          </Link>
        ))}

        <div className="border-t border-brand-900/40 pt-2 mt-2 space-y-1">
          {type === 'buyer' && !isSeller && (
            <Link to="/become-seller" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm bg-accent-500/20 text-accent-400 hover:bg-accent-500/30 transition">
              <span className="text-base sm:text-lg">⭐</span>
              <span>Become a Seller</span>
            </Link>
          )}
          {isSeller && type === 'buyer' && (
            <Link to="/seller" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm bg-accent-500/20 text-accent-400 hover:bg-accent-500/30 transition">
              <span className="text-base sm:text-lg">🏪</span>
              <span>Seller Dashboard</span>
            </Link>
          )}
          {isSeller && type === 'seller' && (
            <Link to="/buyer" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm hover:bg-ink-800 text-cream-200 transition">
              <span className="text-base sm:text-lg">👤</span>
              <span>Buyer Dashboard</span>
            </Link>
          )}
          {logoutError && <p role="alert" className="text-red-300 text-xs p-2">{logoutError}</p>}
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs sm:text-sm text-red-400 hover:bg-red-900/20 transition">
            <span className="text-base sm:text-lg">🚪</span>
            <span>Logout</span>
          </button>
        </div>
      </nav>
    </>
  )

  return (
    <div className="min-h-screen flex flex-col bg-cream-100">
      {/* ✅ MAIN NAVBAR — Now visible on all dashboard pages */}
      <Navbar />

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Desktop sidebar */}
        <aside className="hidden md:block w-64 bg-ink-900 text-cream-100 flex-shrink-0">
          <div className="sticky top-24">
            <Sidebar />
          </div>
        </aside>

        {/* Mobile header (for dashboard-specific menu) */}
        <div className="md:hidden bg-ink-900 text-cream-100 px-4 py-2.5 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-600 to-brand-900 rounded-lg flex items-center justify-center text-accent-400 font-serif font-bold text-sm">IZ</div>
            <div>
              <div className="text-xs font-serif font-bold text-accent-400">
                {type === 'seller' ? 'Seller Panel' : 'My Account'}
              </div>
              <div className="text-[10px] text-brand-400 truncate max-w-[120px]">{user?.username}</div>
            </div>
          </div>
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="p-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <>
            <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
            <aside className="fixed top-0 left-0 h-full w-64 bg-ink-900 text-cream-100 z-50 md:hidden overflow-y-auto animate-slide-up">
              <Sidebar mobile />
            </aside>
          </>
        )}

        {/* Main content */}
        <main className="flex-1 p-3 sm:p-4 md:p-6 lg:p-8 w-full overflow-x-hidden pb-24 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Footer + floating contact on dashboard pages */}
      <Footer />

    </div>
  )
}
