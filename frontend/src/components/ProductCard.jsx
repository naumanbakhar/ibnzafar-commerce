import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../store/cartStore'
import { money } from '../store/StoreProvider'
import StoreIcon from './StoreIcon'

export default function ProductCard({ product }) {
  const [added, setAdded] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const addItem = useCart(s => s.addItem)
  const qty = useCart(s => s.items.find(i=>i.id===product.id)?.quantity || 0)
  const price = Number(product.price)
  const sale = product.discount_price !== null && product.discount_price !== '' && product.discount_price !== undefined && Number(product.discount_price)<price
  const displayPrice = sale ? Number(product.discount_price) : price
  const stock = Number(product.stock || 0)
  const available = stock > qty && qty < 100
  const url = '/product/' + product.slug
  const image = product.image_url || product.image
  useEffect(() => {setImageFailed(false)}, [image])
  useEffect(() => {
    if (!added) return
    const timer = setTimeout(()=>setAdded(false), 1600)
    return ()=>clearTimeout(timer)
  }, [added])

  return <article className="market-product">
    <Link to={url} className="market-product-media" aria-label={'View '+product.name}>
      {image&&!imageFailed?<img src={image} alt={product.name} loading="lazy" decoding="async" onError={()=>setImageFailed(true)}/>:<div className="market-product-placeholder"><StoreIcon name="image" size={40}/></div>}
      {sale&&price>0&&<span className="market-sale">−{Math.round((1-displayPrice/price)*100)}%</span>}
      {!stock&&<span className="market-sold-out">Out of stock</span>}
    </Link>
    <div className="market-product-content">
      <p className="market-product-category">{product.category_name}</p>
      <Link className="market-product-name" to={url}><h3>{product.name}</h3></Link>
      <div className="market-price"><strong>Rs {money(displayPrice)}</strong>{sale&&<del>Rs {money(price)}</del>}</div>
      <button type="button" className={'market-add'+(added?' is-added':'')} disabled={!available} onClick={()=>{addItem(product);setAdded(true)}} aria-label={'Add '+product.name+' to bag'}><StoreIcon name={added?'check':'bag'} size={17}/>{added?'Added to bag':!stock?'Out of stock':!available?'In your bag':'Add to bag'}</button>
      <span role="status" className="sr-only">{added?product.name+' added to bag':''}</span>
    </div>
  </article>
}
