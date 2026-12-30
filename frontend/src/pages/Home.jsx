import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useStoreSettings, money } from '../store/StoreProvider'
import ProductCard from '../components/ProductCard'
import StoreIcon from '../components/StoreIcon'
import StoreLink from '../components/StoreLink'

const list = response => {
  const data = response?.data?.results ?? response?.data
  return Array.isArray(data) ? data : []
}

export default function Home() {
  const settings = useStoreSettings()
  const [products,setProducts] = useState([])
  const [categories,setCategories] = useState([])
  const [banners,setBanners] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState(false)
  const [imageFailed,setImageFailed] = useState(false)
  useEffect(()=>{
    let active = true
    async function load() {
      const [p,c,b] = await Promise.allSettled([
        api.get('/products-by-placement/?page=homepage&section=products_row_1&limit=12&fallback=true'),
        api.get('/categories/'), api.get('/banners/')
      ])
      if (!active) return
      if (c.status==='fulfilled') setCategories(list(c.value))
      if (b.status==='fulfilled') setBanners(list(b.value).filter(x=>x.placement?.startsWith('homepage')))
      if (p.status==='fulfilled') setProducts(p.value.data.products || [])
      else {
        try {const res=await api.get('/products/');if (active) setProducts(list(res))}
        catch {if(active) setError(true)}
      }
      if(active) setLoading(false)
    }
    load()
    return ()=>{active=false}
  },[])
  const image = settings.hero_image || products.find(p=>p.image_url || p.image)?.image_url || products.find(p=>p.image)?.image
  useEffect(()=>{setImageFailed(false)},[image])
  return <div className="store-home market-shell">
    <section className="store-hero">
      <div className="hero-copy">
        <p className="hero-eyebrow">Shop the marketplace</p>
        <h1>{settings.hero_title}</h1>
        <p className="hero-description">{settings.hero_description}</p>
        <div className="hero-buttons"><Link to="/products" className="hero-primary">Explore the collection <StoreIcon name="arrow" size={21}/></Link><Link to="/categories" className="hero-secondary">Browse categories</Link></div>
      </div>
      <div className="hero-media">
        {image&&!imageFailed?<img src={image} alt="Marketplace collection" className="hero-photo" fetchPriority="high" onError={()=>setImageFailed(true)}/>:<div className="hero-wordmark" aria-hidden="true"><span>IZ</span><div>{settings.store_name}</div></div>}
      </div>
    </section>
    <div className="store-promises">
      <div><StoreIcon name="truck" size={27}/><span><b>Delivery made simple</b><small>Free shipping from Rs {money(settings.free_shipping_threshold)}</small></span></div>
      <div><StoreIcon name="shield" size={27}/><span><b>{settings.cod_enabled?'Pay on delivery':'Flexible checkout'}</b><small>Clear pricing at checkout</small></span></div>
      <Link to="/orders"><StoreIcon name="box" size={27}/><span><b>Track your orders</b><small>Manage purchases and deliveries</small></span></Link>
    </div>
    {categories.length>0&&<section className="store-section">
      <div className="section-heading"><h2>Shop by category</h2><Link to="/categories">View all <StoreIcon name="arrow" size={17}/></Link></div>
      <div className="store-categories">{categories.map(c=><Link key={c.id} to={'/category/'+c.slug}><div className="category-media">{c.image_url?<img src={c.image_url} alt="" loading="lazy"/>:<StoreIcon name="box" size={42}/>}</div><div className="category-caption"><span><b>{c.name}</b><small>{c.product_count} {c.product_count===1?'product':'products'}</small></span><StoreIcon name="arrow" size={18}/></div></Link>)}</div>
    </section>}
    <section className="store-section">
      <div className="section-heading"><div><h2>Explore our collection</h2><p>Discover products from the IbnZafar marketplace.</p></div><Link to="/products">Shop all <StoreIcon name="arrow" size={17}/></Link></div>
      {loading?<div className="store-products" role="status" aria-label="Loading products">{[1,2,3,4].map(i=><div className="product-skeleton" key={i}/>)}</div>:error?<p className="empty-state" role="alert">Could not load products. Please refresh the page.</p>:products.length===0?<p className="empty-state">New products will be available soon.</p>:<div className={"store-products"+(products.length===3?" collection-three":"")}>{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>}
    </section>
    {banners.length>0&&<section className="store-section store-promos" aria-label="Store offers">{banners.map(b=><StoreLink key={b.id} to={b.cta_link||'/products'}><div className="promo-copy">{b.badge_text&&<small>{b.badge_text}</small>}<h2>{b.title} {b.highlight}</h2><p>{b.subtitle}</p><span>{b.cta_text||'Explore'} <StoreIcon name="arrow" size={17}/></span></div>{b.image_url&&<img src={b.image_url} alt="" loading="lazy"/>}</StoreLink>)}</section>}
    {settings.allow_seller_applications&&<section className="store-seller"><div><h2>Build your business on {settings.store_name}.</h2><p>Apply to join the marketplace and manage your listings and orders.</p></div><Link to="/become-seller" className="hero-primary">Become a seller <StoreIcon name="arrow" size={20}/></Link></section>}
  </div>
}
