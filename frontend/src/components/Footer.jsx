import {Link} from 'react-router-dom'
import {useState} from 'react'
import api from '../api/axios'
import {useStoreSettings} from '../store/StoreProvider'
export default function Footer(){
  const settings=useStoreSettings(),[email,setEmail]=useState(''),[message,setMessage]=useState('')
  async function subscribe(e){e.preventDefault();try{await api.post('/auth/newsletter/',{email});setMessage('You’re subscribed.');setEmail('')}catch(err){setMessage(err?.response?.data?.email?.[0]||'Could not subscribe. Please try again.')}}
  return <footer className="commerce-footer"><div className="footer-inner"><div><h2>{settings.store_name}</h2><p>{settings.about_text}</p>{settings.support_email&&<a href={'mailto:'+settings.support_email}>{settings.support_email}</a>}{settings.support_phone&&<a href={'tel:'+settings.support_phone}>{settings.support_phone}</a>}</div><div><h3>Shop</h3><Link to="/products">All products</Link><Link to="/categories">Categories</Link><Link to="/orders">My orders</Link><Link to="/become-seller">Become a seller</Link></div><div><h3>Customer care</h3><Link to="/shipping">Shipping</Link><Link to="/returns">Returns</Link><Link to="/contact">Contact</Link><Link to="/faq">Help</Link></div><div><h3>Stay in the loop</h3><form onSubmit={subscribe}><label htmlFor="newsletter" className="sr-only">Email</label><input id="newsletter" type="email" required placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)}/><button type="submit">Subscribe</button></form><p role="status">{message}</p></div></div><div className="footer-bottom">© {new Date().getFullYear()} {settings.store_name}</div></footer>
}
