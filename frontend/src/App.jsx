import {useEffect} from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import AIChatbot from './components/AIChatbot'
import SEO from './components/SEO'
import Navbar from './components/Navbar'
import Loader from './components/Loader'
import Footer from './components/Footer'
import Support from './pages/Support'
import {useStoreSettings} from './store/StoreProvider'
import DashboardLayout from './components/DashboardLayout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
import ProductDetail from './pages/ProductDetail'
import Products from './pages/Products'
import CategoryPage from './pages/CategoryPage'
import Categories from './pages/Categories'
import BecomeSeller from './pages/BecomeSeller'
import Profile from './pages/Profile'
import BuyerOverview from './pages/BuyerOverview'
import SellerOverview from './pages/SellerOverview'
import SellerProducts from './pages/SellerProducts'
import SellerAddProduct from './pages/SellerAddProduct'
import SellerOrders from './pages/SellerOrders'
import { useAuth } from './store/authStore'

function RequireAuth({ children }) {
  const { isAuthenticated, authReady } = useAuth()
  const location = useLocation()
  if (!authReady) return <Loader text="Checking your account…" />
  if (!isAuthenticated) return <Navigate to="/login" state={{from: location.pathname}} replace />
  return children
}

function RequireSeller({ children }) {
  const { isAuthenticated, isSeller, authReady } = useAuth()
  const location = useLocation()
  if (!authReady) return <Loader text="Checking your account…" />
  if (!isAuthenticated) return <Navigate to="/login" state={{from: location.pathname}} replace />
  if (!isSeller) return <Navigate to="/become-seller" replace />
  return children
}

export default function App() {
  const settings=useStoreSettings()
  const {pathname}=useLocation()
  const needsPageSEO= !/^\/(product|category)\/[^/]+\/?$/.test(pathname)
  useEffect(()=>{useAuth.getState().refreshProfile()},[])
  return (
    <div className="min-h-screen flex flex-col bg-cream-100 w-full">
      {needsPageSEO && <SEO />}
      <Routes>
        {/* PUBLIC PAGES — Navbar + Footer */}
        <Route path="/*" element={
          <>
            <a className="skip-link" href="#main-content">Skip to content</a>
            <Navbar />
            <main id="main-content" className="flex-1 w-full">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                {["/contact","/shipping","/returns","/faq"].map(path=><Route key={path} path={path} element={<Support/>}/>)}
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><MyOrders /></RequireAuth>} />
                <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
                <Route path="/products" element={<Products />} />
                <Route path="/product/:slug" element={<ProductDetail />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/category/:slug" element={<CategoryPage />} />
                <Route path="/become-seller" element={<RequireAuth><BecomeSeller /></RequireAuth>} />
                <Route path="*" element={<div className="p-16 text-center"><h1>Page not found</h1><a href="/">Return to shop</a></div>}/>
              </Routes>
            </main>
            <Footer />

          </>
        } />

        {/* BUYER DASHBOARD — now includes Navbar via DashboardLayout */}
        <Route path="/buyer" element={<RequireAuth><DashboardLayout type="buyer" /></RequireAuth>}>
          <Route index element={<BuyerOverview />} />
          <Route path="orders" element={<MyOrders />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        {/* SELLER DASHBOARD — now includes Navbar via DashboardLayout */}
        <Route path="/seller" element={<RequireSeller><DashboardLayout type="seller" /></RequireSeller>}>
          <Route index element={<SellerOverview />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="add-product" element={<SellerAddProduct />} />
          <Route path="orders" element={<SellerOrders />} />
        </Route>
      </Routes>

      {settings.support_enabled && <AIChatbot />}
    </div>
  )
}
