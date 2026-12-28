import {useState} from 'react'
import {useLocation, Link} from 'react-router-dom'
import {useStoreSettings} from '../store/StoreProvider'
import api from '../api/axios'
export default function Support(){
 const {pathname}=useLocation(),s=useStoreSettings(),[msg,setMsg]=useState(''),[form,setForm]=useState({name:'',email:'',subject:'',message:''})
 async function submit(e){e.preventDefault();try{await api.post('/auth/contact/',form);setMsg('Your message has been sent.');setForm({name:'',email:'',subject:'',message:''})}catch{setMsg('Unable to send your message. Please try again.')}}
 const title={'/shipping':'Shipping and delivery','/returns':'Returns and exchanges','/faq':'Help center','/contact':'Contact us'}[pathname]
 return <div className="max-w-2xl mx-auto p-8 my-10 rounded-2xl border bg-white"><h1 className="font-serif text-3xl font-bold mb-5">{title}</h1>{pathname==='/shipping'?<p className="whitespace-pre-wrap">{s.shipping_policy}</p>:pathname==='/returns'?<p className="whitespace-pre-wrap">{s.returns_policy}</p>:pathname==='/faq'?<><p>View your order status from <Link className="text-accent-700 underline" to="/orders">My orders</Link>.</p><p className="my-3">{s.shipping_policy}</p><p>{s.returns_policy}</p></>:<form className="space-y-3" onSubmit={submit}>{['name','email','subject','message'].map(k=><label key={k} className="block text-sm capitalize">{k}{k==='message'?<textarea className="w-full border p-3 rounded" required rows="5" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>:<input className="w-full border p-3 rounded" required type={k==='email'?'email':'text'} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>}</label>)}<button className="hero-primary" type="submit">Send inquiry</button><p role="status">{msg}</p></form>}</div>
}
