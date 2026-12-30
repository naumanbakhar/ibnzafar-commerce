import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import api from '../api/axios'
import StoreIcon from '../components/StoreIcon'

export default function Categories(){
  const [categories,setCategories]=useState([])
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    const controller=new AbortController()
    api.get('/categories/',{signal:controller.signal}).then(({data})=>{setCategories(Array.isArray(data)?data:data.results||[]);setStatus('ready')})
      .catch(()=>{if(!controller.signal.aborted)setStatus('error')})
    return()=>controller.abort()
  },[])
  return <div className="market-shell market-page">
    <nav className="flex items-center gap-2 text-sm text-ink-500 mb-5" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Categories</span></nav>
    <div className="market-page-heading"><div><h1>Shop by category</h1><p>Find products across the marketplace.</p></div></div>
    {status==='loading'?<div role="status" className="empty-state">Loading categories…</div>:status==='error'?<div role="alert" className="empty-state">Could not load categories. Please try again.</div>:categories.length===0?<div className="empty-state">New categories will be available soon. <Link to="/products" className="hero-primary mt-4">Browse products</Link></div>:
    <div className="store-categories">{categories.map(c=><Link key={c.id} to={'/category/'+c.slug}><div className="category-media">{c.image_url?<img src={c.image_url} alt="" loading="lazy"/>:<StoreIcon name="box" size={42}/>}</div><div className="category-caption"><span><b>{c.name}</b><small>{c.product_count} {c.product_count===1?'product':'products'}</small></span><StoreIcon name="arrow" size={18}/></div></Link>)}</div>}
  </div>
}
