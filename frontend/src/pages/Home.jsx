import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import api from '../api/axios'
import {useStoreSettings,money} from '../store/StoreProvider'
import ProductCard from '../components/ProductCard'

const list=r=>r?.data?.results||r?.data||[]
export default function Home(){
  const settings=useStoreSettings()
  const [products,setProducts]=useState([])
  const [categories,setCategories]=useState([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState(false)
  const [banners,setBanners]=useState([])
  useEffect(()=>{
    Promise.all([api.get('/products-by-placement/?page=homepage&section=products_row_1&limit=12&fallback=true'),api.get('/categories/'),api.get('/banners/?page_size=100')])
      .then(([p,c,b])=>{setProducts(p.data.products||p.data.results||[]);setCategories(list(c));setBanners(list(b).filter(x=>x.placement.startsWith('homepage')))})
      .catch(async()=>{try{const p=await api.get('/products/');setProducts(list(p));const c=await api.get('/categories/');setCategories(list(c))}catch{setError(true)}}).finally(()=>setLoading(false))
  },[])
  return <div className="store-home">
    {settings.announcement&&<div className="store-announcement">{settings.announcement}</div>}
    <section className="store-hero">
      <div className="hero-copy"><div className="hero-eyebrow">{settings.store_name} / Marketplace</div><h1>{settings.hero_title}</h1><p>{settings.hero_description}</p><div className="hero-buttons"><Link to="/products" className="hero-primary">Explore the collection <span>→</span></Link><Link to="/categories" className="hero-secondary">All categories</Link></div></div>
      {settings.hero_image&&<img className="hero-photo" src={settings.hero_image} alt="A curated selection of marketplace essentials"/>}
      {!settings.hero_image&&<div className="hero-wordmark">IZ<span>Thoughtfully curated.</span></div>}
    </section>
    <div className="store-promises">
      <div><b>Delivery made simple</b><span>Free shipping from Rs {money(settings.free_shipping_threshold)}</span></div>
      <div><b>{settings.cod_enabled?'Pay on delivery':'Flexible checkout'}</b><span>Clear pricing at checkout</span></div>
      <div><b>Track your orders</b><span>Manage purchases in your account</span></div>
    </div>
    {categories.length>0&&<section className="store-section"><div className="section-heading"><div><span>SHOP BY CATEGORY</span><h2>Find your essentials</h2></div><Link to="/categories">View all categories →</Link></div><div className="store-categories">{categories.map(c=><Link key={c.id} to={'/category/'+c.slug}><div>{c.image_url?<img src={c.image_url} alt=""/>:<span className="category-letter">{c.name[0]}</span>}</div><b>{c.name}</b><small>{c.product_count} products</small></Link>)}</div></section>}
    <section className="store-section"><div className="section-heading"><div><span>THE MARKETPLACE</span><h2>Explore our collection</h2></div><Link to="/products">Shop all products →</Link></div>
      {loading?<p className="empty-state">Loading the collection…</p>:error?<p className="empty-state">We couldn’t load the collection. Please refresh shortly.</p>:products.length===0?<p className="empty-state">New products will be available soon.</p>:<div className="store-products">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>}
    </section>
    {banners.length>0&&<section className="store-section"><div className="store-promos">{banners.map(b=><Link key={b.id} to={b.cta_link||'/products'} style={{background:b.image_url?`linear-gradient(90deg,rgba(15,35,29,.82),rgba(15,35,29,.3)),url("${b.image_url}") center/cover`:`linear-gradient(120deg,${b.gradient_from},${b.gradient_to})`}}><small>{b.badge_text}</small><h2>{b.title} <span style={{color:b.accent_color}}>{b.highlight}</span></h2><p>{b.subtitle}</p><b>{b.cta_text} →</b></Link>)}</div></section>}
    <section className="store-seller"><div><span>SELL WITH US</span><h2>Build your business on {settings.store_name}.</h2><p>Apply to join the marketplace and manage your listings and orders.</p></div>{settings.allow_seller_applications&&<Link to="/become-seller" className="hero-primary">Become a seller →</Link>}</section>
  </div>
}
