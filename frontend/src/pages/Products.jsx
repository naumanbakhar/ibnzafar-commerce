import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import ProductCard from '../components/ProductCard'
import StoreIcon from '../components/StoreIcon'

export default function Products() {
  const [products,setProducts]=useState([])
  const [count,setCount]=useState(0)
  const [nextPage,setNextPage]=useState(false)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [params,setParams]=useSearchParams()
  const search=params.get('search')||''
  const category=params.get('category')||''
  const sort=params.get('ordering')||'-sold_count'
  const page=Math.max(1,parseInt(params.get('page'),10)||1)
  useEffect(()=>{
    const controller=new AbortController()
    setLoading(true);setError('')
    const qs=new URLSearchParams({ordering:sort,page:String(page)})
    if(search) qs.set('search',search)
    if(category) qs.set('category_slug',category)
    api.get('/products/?'+qs,{signal:controller.signal}).then(({data})=>{
      if(controller.signal.aborted) return
      const list=Array.isArray(data)?data:data.results||[]
      setProducts(list);setCount(data.count??list.length);setNextPage(!!data.next)
    }).catch(()=>{if(!controller.signal.aborted){setError('Could not load the catalog. Please try again.');setProducts([])}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return()=>controller.abort()
  },[search,category,sort,page])
  const update=(key,value)=>{
    const next=new URLSearchParams(params)
    if(key!=='page')next.delete('page')
    if(value)next.set(key,value);else next.delete(key)
    setParams(next)
  }
  return <div className="market-shell market-page">
    <nav className="flex items-center gap-2 text-sm text-ink-500 mb-5" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Products</span></nav>
    <div className="market-page-heading">
      <div><h1>{search?'Search results for “'+search+'”':category?'Products in '+category:'All products'}</h1><p>{loading?'Loading…':error?'':count+' products'}</p></div>
      <div className="market-page-actions"><label className="market-sort">Sort by <select value={sort} onChange={e=>update('ordering',e.target.value)}><option value="-sold_count">Top selling</option><option value="-views_count">Trending</option><option value="-created_at">Newest</option><option value="price">Price: low to high</option><option value="-price">Price: high to low</option></select></label>{(search||category)&&<button className="market-page-clear" onClick={()=>setParams({})}>Clear filters</button>}</div>
    </div>
    {loading?<div className="market-product-grid" role="status" aria-label="Loading products">{[1,2,3,4].map(i=><div className="product-skeleton" key={i}/>)}</div>:error?<div className="empty-state" role="alert">{error} <button className="hero-primary mt-4" onClick={()=>window.location.reload()}>Try again</button></div>:!products.length?<div className="empty-state"><StoreIcon name="search" size={38} className="mx-auto mb-3"/><h2 className="text-xl font-semibold text-brand-800">No products found</h2><p className="mt-2">Try another search or browse all products.</p><Link to="/products" className="hero-primary mt-5">Browse products</Link></div>:<>
      <div className="market-product-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>
      {(page>1||nextPage)&&<nav aria-label="Product pages" className="flex items-center justify-center gap-4 mt-8"><button className="market-page-clear" disabled={page===1} onClick={()=>update('page',String(page-1))}>Previous</button><span className="text-sm">Page {page}</span><button className="market-page-clear" disabled={!nextPage} onClick={()=>update('page',String(page+1))}>Next</button></nav>}
    </>}
  </div>
}
