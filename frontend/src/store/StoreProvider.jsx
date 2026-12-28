import {createContext, useContext, useEffect, useState} from 'react'
import api from '../api/axios'
const initial={store_name:'Ibn E Zafar',announcement:'Discover a better way to shop.',hero_title:'Everyday essentials. Exceptional style.',hero_description:'Explore a thoughtfully curated marketplace for tech, fashion and beauty.',hero_image:'',shipping_cost:200,free_shipping_threshold:2000,cod_enabled:true,jazzcash_number:'',easypaisa_number:'',support_enabled:true,allow_seller_applications:true,require_seller_approval:true,shipping_policy:'Shipping is calculated at checkout.',returns_policy:'Contact our team to request a return.',about_text:'Discover a thoughtfully curated marketplace.'}
const Context=createContext(initial)
export function StoreProvider({children}) {
  const [settings,setSettings]=useState(initial)
  useEffect(()=>{api.get('/store-settings/').then(r=>setSettings({...initial,...r.data})).catch(()=>{})},[])
  useEffect(()=>{document.title=settings.store_name+' — Online Marketplace'},[settings.store_name])
  return <Context.Provider value={settings}>{children}</Context.Provider>
}
export const useStoreSettings=()=>useContext(Context)
export const money=value=>Number(value||0).toLocaleString('en-PK',{maximumFractionDigits:2})
