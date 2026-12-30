import { Link } from 'react-router-dom'
import { useState } from 'react'
import api from '../api/axios'
import {useStoreSettings} from '../store/StoreProvider'
import StoreIcon from './StoreIcon'
export default function Footer(){
  const settings=useStoreSettings(),[email,setEmail]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  async function subscribe(e){
    e.preventDefault();setBusy(true);setMessage('')
    try{
      // Required for signed-in sessions; also establishes CSRF cookie for first visit.
      await api.get('/auth/browser/csrf/')
      await api.post('/auth/newsletter/',{email});setMessage('You’re subscribed.');setEmail('')
    }catch(err){setMessage(err?.response?.data?.email?.[0]||'Could not subscribe. Please try again.')}
    finally{setBusy(false)}
  }
  return <footer className="commerce-footer">
    <div className="footer-inner market-shell">
      <div><Link to="/" className="market-brand footer-brand"><span className="market-monogram">IZ</span><span>{settings.store_name}</span></Link><p>{settings.about_text}</p>{settings.support_email&&<a href={'mailto:'+settings.support_email}>{settings.support_email}</a>}{settings.support_phone&&<a href={'tel:'+settings.support_phone}>{settings.support_phone}</a>}</div>
      <div><h3>Shop</h3><Link to="/products">All products</Link><Link to="/categories">Categories</Link><Link to="/orders">My orders</Link>{settings.allow_seller_applications&&<Link to="/become-seller">Become a seller</Link>}</div>
      <div><h3>Customer care</h3><Link to="/shipping">Shipping</Link><Link to="/returns">Returns</Link><Link to="/contact">Contact</Link><Link to="/faq">Help</Link></div>
      <div><h3>Stay in the loop</h3><p>Get store updates by email.</p><form onSubmit={subscribe}><label htmlFor="newsletter" className="sr-only">Email address</label><input id="newsletter" type="email" autoComplete="email" required placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)}/><button type="submit" disabled={busy} aria-label="Subscribe">{busy?'Wait…':<StoreIcon name="arrow" size={20}/>}</button></form><p role="status">{message}</p></div>
    </div>
    <div className="footer-bottom market-shell"><span>© {new Date().getFullYear()} {settings.store_name}</span></div>
  </footer>
}
