import {useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {useAuth} from '../store/authStore'
import {useStoreSettings} from '../store/StoreProvider'
export default function BecomeSeller(){
  const {becomeSeller,refreshProfile,user}=useAuth();const settings=useStoreSettings();const navigate=useNavigate()
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('')
  async function apply(){setBusy(true);setError('');try{const res=await becomeSeller();setMessage(res.message);if(res.is_seller)navigate('/seller')}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function refresh(){await refreshProfile(); if(useAuth.getState().isSeller) navigate('/seller');else setMessage('Your seller access is not yet approved.')}
  return <div className="max-w-xl mx-auto my-12 p-8 bg-white border border-ink-200 rounded-2xl shadow-warm"><p className="text-xs font-bold tracking-widest text-accent-700">MARKETPLACE PARTNERS</p><h1 className="text-3xl font-serif font-bold mt-3">Grow with {settings.store_name}</h1><p className="my-4 text-ink-600">Apply for a seller account. Approved sellers can submit listings, manage inventory, and view orders containing their products. Listings are reviewed by store administrators before publication.</p>{error&&<p role="alert" className="p-3 bg-red-50 text-red-700 rounded">{error}</p>}{message&&<p role="status" className="p-3 my-3 bg-green-50 text-green-800 rounded">{message}</p>}{user?.is_seller?<button className="hero-primary" onClick={()=>navigate('/seller')}>Open seller dashboard</button>:<><button onClick={apply} disabled={busy||!settings.allow_seller_applications} className="hero-primary w-full">{busy?'Submitting…':settings.allow_seller_applications?'Submit seller application':'Applications closed'}</button><button onClick={refresh} className="w-full text-accent-800 py-3">Check approval status</button></>}</div>
}
