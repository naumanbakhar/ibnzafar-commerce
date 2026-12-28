import {useEffect,useRef,useState} from 'react'
import api from '../api/axios'
import {useAuth} from '../store/authStore'
import './AIChatbot.css'

const labels = {
  en:{ask:'Ask anything…',newChat:'New chat',support:'Human support',history:'Conversations',send:'Send message',privacy:'Chats are stored on this store’s server. Never share passwords or payment PINs.',welcome:'How can I help you?',thinking:'Checking your request…',delete:'Delete chat'},
  ur:{ask:'اپنا سوال لکھیں…',newChat:'نئی گفتگو',support:'انسانی مدد',history:'گفتگو',send:'پیغام بھیجیں',privacy:'گفتگو اسٹور کے سرور پر محفوظ ہوتی ہے۔ پاس ورڈ یا پن شیئر نہ کریں۔',welcome:'میں آپ کی کیسے مدد کر سکتا ہوں؟',thinking:'آپ کا سوال دیکھا جا رہا ہے…',delete:'گفتگو حذف کریں'},
  roman:{ask:'Apna sawal likhein…',newChat:'Nayi chat',support:'Insani madad',history:'Guftagu',send:'Message bhejein',privacy:'Chat store ke server par save hoti hai. Password ya payment PIN share na karein.',welcome:'Main aapki kya madad kar sakta hoon?',thinking:'Aap ka sawal check ho raha hai…',delete:'Chat delete karein'},
}
const icons={
  chat:<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.5-4A8.5 8.5 0 1 1 21 11.5Z"/>,
  send:<><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
  spark:<><path d="M12 2 14.2 8.8 21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2Z"/><path d="M20 2v4m-2-2h4"/></>,
  close:<path d="m6 6 12 12M18 6 6 18"/>,
  plus:<path d="M12 5v14M5 12h14"/>,
  history:<><path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/><path d="M12 7v6l4 2"/></>,
  lock:<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
}
function Icon({name,size=18}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>}
const money = value => 'Rs '+Number(value).toLocaleString('en-PK',{maximumFractionDigits:2})
function Message({item,onSupport}) {
  const d=item.data||{},user=item.role==='user'
  return <div className={'assistant-row '+(user?'customer':'bot')}>
    {!user&&<div className="assistant-mini"><Icon name="spark" size={15}/></div>}
    <div className="assistant-message-block">
      <div className={'assistant-bubble '+(user?'customer':'bot')} dir={d.language==='ur'?'rtl':'auto'}>{item.content}</div>
      {!user&&d.products?.length>0&&<div className={'assistant-products '+(d.comparison?'comparison':'')}>
        {d.comparison&&<div className="assistant-compare-label">Catalog comparison</div>}
        {d.budget!==null&&d.budget!==undefined&&<div className="assistant-source">Budget: {money(d.budget)}</div>}
        {d.products.map(p=><a className="assistant-product" href={'/product/'+encodeURIComponent(p.slug)} key={p.id}>
          {p.image?<img src={p.image} alt="" loading="lazy"/>:<div className="assistant-product-placeholder"><Icon name="spark"/></div>}
          <div><small>{p.category}{p.brand?' · '+p.brand:''}</small><strong>{p.name}</strong><span className="assistant-price">{money(p.price)}</span><span className={'assistant-stock '+(p.stock?'available':'unavailable')}>{p.stock?'In stock · '+p.stock:'Out of stock'}</span>{d.comparison&&p.description&&<p>{p.description}</p>}</div><span className="assistant-product-arrow">›</span>
        </a>)}
      </div>}
      {!user&&d.orders?.length>0&&<div className="assistant-orders">{d.orders.map(o=><div className="assistant-order" key={o.number}><strong>{o.number}</strong><span className="assistant-status">{o.status}</span><dl><dt>Total</dt><dd>{money(o.total)}</dd><dt>Payment</dt><dd>{o.payment_status}</dd><dt>Tracking</dt><dd>{o.tracking||'Not yet assigned'}</dd><dt>Estimated delivery</dt><dd>{o.estimated_delivery||'Not yet recorded'}</dd></dl></div>)}</div>}
      {!user&&d.links?.map(l=><a className="assistant-link" href={l.url} key={l.url}>{l.label} ↗</a>)}
      {!user&&d.support_available&&<button className="assistant-action" onClick={onSupport}>Contact human support</button>}
      {!user&&d.sources?.length>0&&<div className="assistant-source">{d.sources.join(' · ')}</div>}
      {!user&&item.mode&&<div className="assistant-message-meta">{item.mode==='ai'?'Local AI response':item.mode==='fallback'?'Catalog fallback':d.used_ai?'AI-assisted · Store data':item.mode==='order'?'Private account data':item.mode==='policy'?'Store policy':item.mode==='knowledge'?'Knowledge base':item.mode==='catalog'?'Live catalog':''}</div>}
    </div>
  </div>
}
function Ticket({ticket}) {
 return <div className="assistant-ticket"><div><strong>Support request</strong><span className="assistant-status">{ticket.status_label}</span></div><p>{ticket.issue}</p><small>Reference {ticket.id.slice(0,8).toUpperCase()}</small>{ticket.staff_reply&&<div className="assistant-staff-reply"><strong>Staff reply</strong><p>{ticket.staff_reply}</p></div>}</div>
}

export default function AIChatbot(){
 const {user,isAuthenticated}=useAuth()
 const identity=isAuthenticated&&user?.id?'account-'+user.id:'guest'
 const key='iz-ai-conversation-'+identity
 const [config,setConfig]=useState(null),[open,setOpen]=useState(false),[message,setMessage]=useState('')
 const [messages,setMessages]=useState([]),[tickets,setTickets]=useState([]),[session,setSession]=useState({})
 const [language,setLanguage]=useState('auto'),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [supportOpen,setSupportOpen]=useState(false),[issue,setIssue]=useState(''),[email,setEmail]=useState('')
 const [historyOpen,setHistoryOpen]=useState(false),[conversations,setConversations]=useState([])
 const [ready,setReady]=useState(false)
 const bottom=useRef(null),input=useRef(null),epoch=useRef(0),pending=useRef(false)
 const lang=language==='auto'?'en':language,ui=labels[lang]||labels.en
 const sessionRef=useRef({})

 function persist(value) {
  sessionRef.current=value
  setSession(value)
  try {if(value.conversation_id) sessionStorage.setItem(key,JSON.stringify(value));else sessionStorage.removeItem(key)}catch{}
 }
 function mergeSession(data,old=sessionRef.current) {
  return {conversation_id:data.conversation_id, ...(data.guest_token||old.guest_token?{guest_token:data.guest_token||old.guest_token}:{})}
 }
 async function loadHistory(value,marker=epoch.current) {
  if(!value?.conversation_id)return
  try{
    const {data}=await api.post('/chatbot/history/',value)
    if(marker!==epoch.current)return
    setMessages(data.messages||[]);setTickets(data.tickets||[]);setLanguage(data.language||'auto');setError('')
  }catch(err){
    if(marker!==epoch.current)return
    if(err.response?.status===404){persist({});setMessages([]);setTickets([])}
    else setError('Could not refresh this conversation. Please try again.')
  }
 }
 useEffect(()=>{
   api.get('/chatbot/config/').then(r=>setConfig(r.data)).catch(()=>setConfig(null))
 },[])
 useEffect(()=>{
   // Never reuse an anonymous conversation or another account’s token after login/logout.
   const marker=++epoch.current
   pending.current=false;setBusy(false);setMessages([]);setTickets([]);setError('');setHistoryOpen(false);setConversations([]);setSupportOpen(false);setIssue('');setEmail('');setMessage('');setReady(false);setLanguage('auto')
   let saved={}
   try{saved=JSON.parse(sessionStorage.getItem(key)||'{}')||{}}catch{}
   sessionRef.current=saved;setSession(saved)
   if(saved.conversation_id)loadHistory(saved,marker).finally(()=>{if(marker===epoch.current)setReady(true)})
   else setReady(true)
 },[key])
 useEffect(()=>{if(open){bottom.current?.scrollIntoView({behavior:'smooth'})}},[messages,tickets,busy,open,supportOpen])
 useEffect(()=>{if(open){if(sessionRef.current.conversation_id&&!pending.current&&ready)loadHistory(sessionRef.current);setTimeout(()=>input.current?.focus(),80)}},[open])
 async function send(text) {
   const value=text.trim()
   if(!value||pending.current||!ready)return
   const marker=epoch.current, old=sessionRef.current
   pending.current=true;setBusy(true);setError('');setMessage('')
   setMessages(prev=>[...prev,{role:'user',content:value,mode:'customer'}])
   try{
     const {data}=await api.post('/chatbot/chat/',{...old,message:value,language},{timeout:((config?.timeout_seconds||45)+30)*1000})
     if(marker!==epoch.current)return
     persist(mergeSession(data,old));setMessages(prev=>[...prev,data.assistant_message||{role:'assistant',content:data.reply,mode:data.mode}])
   }catch(err){
     if(marker!==epoch.current)return
     setMessages(prev=>prev.slice(0,-1));setMessage(value)
     setError(err.response?.status===429?'Too many messages. Please wait a minute.':err.response?.status===404?'This chat has expired. Start a new chat.':err.response?.status===403?'The assistant is currently disabled.':'Could not deliver your message. Your text is ready to retry.')
   }finally{if(marker===epoch.current){pending.current=false;setBusy(false)}}
 }
 function newChat() {
   if(pending.current)return
   ++epoch.current;persist({});setMessages([]);setTickets([]);setMessage('');setError('');setSupportOpen(false);setHistoryOpen(false);setIssue('');setEmail('')
 }
 async function deleteChat(){
   if(!session.conversation_id||pending.current)return
   if(!window.confirm('Delete this conversation and its support tickets from the store server?'))return
   const marker=epoch.current
   pending.current=true;setBusy(true)
   try{await api.post('/chatbot/forget/',session);if(marker===epoch.current){pending.current=false;newChat()}}
   catch(err){if(marker===epoch.current){if(err.response?.status===404){pending.current=false;newChat()}else setError('Could not delete the conversation. Try again.')}}
   finally{if(marker===epoch.current){pending.current=false;setBusy(false)}else if(!pending.current)setBusy(false)}
 }
 async function showHistory(){
   const marker=epoch.current;setHistoryOpen(v=>!v);if(!isAuthenticated)return
   try{const {data}=await api.get('/chatbot/conversations/');if(marker===epoch.current)setConversations(data)}catch{if(marker===epoch.current)setError('Conversation list unavailable. Please sign in again.')}
 }
 function startNewChat(){
   if(!isAuthenticated&&session.conversation_id&&!window.confirm('Start a new guest chat? You will lose access to this conversation and its support replies.'))return
   newChat()
 }
 async function resume(id){
   if(pending.current)return
   const marker=++epoch.current
   const val={conversation_id:id};persist(val);setMessages([]);setTickets([]);setHistoryOpen(false);setReady(false);setError('')
   await loadHistory(val,marker);if(marker===epoch.current)setReady(true)
 }
 async function createTicket(e){
   e.preventDefault();if(pending.current||!issue.trim()||!ready)return
   const marker=epoch.current,old=sessionRef.current
   pending.current=true;setBusy(true);setError('')
   try{
    const {data}=await api.post('/chatbot/support/',{...old,issue:issue.trim(),email:email.trim()})
    if(marker!==epoch.current)return
    persist(mergeSession(data,old));setTickets(prev=>[data.ticket,...prev]);setIssue('');setEmail('');setSupportOpen(false)
   }catch{if(marker===epoch.current)setError('Could not submit the ticket. Check your email and try again.')}
   finally{if(marker===epoch.current){pending.current=false;setBusy(false)}}
 }
 if(!config?.enabled)return null
 const prompts=(config.quick_prompts||[]).filter(p=>{const t=p.toLowerCase();return !(!config.allow_catalog&&/product|compare/.test(t)||!config.allow_order_lookup&&/order/.test(t)||!config.allow_human_support&&/support/.test(t))})
 return <div className="iz-assistant">
  {open&&<section className="assistant-panel" aria-label="Shopping assistant">
   <header className="assistant-header"><div className="assistant-avatar"><Icon name="spark" size={24}/></div><div className="assistant-heading"><strong>{config.name}</strong><span><i/> {config.mode==='local_ai'?'Local AI + live store data':'Live catalog assistance'}</span></div><button type="button" className="assistant-icon-button assistant-close" title="Close chat" aria-label="Close chat" onClick={()=>setOpen(false)}><Icon name="close" size={21}/></button></header>
   <div className="assistant-toolbar">
    <button type="button" onClick={startNewChat} disabled={busy||!ready} title={ui.newChat}><Icon name="plus" size={15}/><span>{ui.newChat}</span></button>
    {isAuthenticated&&<button type="button" onClick={showHistory} disabled={busy} title={ui.history}><Icon name="history" size={15}/><span>{ui.history}</span></button>}
    <label className="assistant-language"><span className="sr-only">Language</span><select aria-label="Chat language" value={language} onChange={e=>setLanguage(e.target.value)} disabled={busy}><option value="auto">Auto</option><option value="en">English</option><option value="ur">اردو</option><option value="roman">Roman Urdu</option></select></label>
   </div>
   {historyOpen&&<div className="assistant-history"><div className="assistant-history-title">Your conversations<button onClick={()=>setHistoryOpen(false)} className="assistant-icon-button" aria-label="Close history"><Icon name="close"/></button></div>{conversations.length?conversations.map(c=><button key={c.id} onClick={()=>resume(c.id)}>{c.title}<small>{new Date(c.updated_at).toLocaleDateString()}</small></button>):<p>No previous conversations yet.</p>}</div>}
   <div className="assistant-scroll" role="log" aria-live="polite" aria-label="Chat messages">
    {!messages.length&&!tickets.length&&<div className="assistant-welcome"><div className="assistant-welcome-icon"><Icon name="spark" size={27}/></div><h3 dir={lang==='ur'?'rtl':'ltr'}>{ui.welcome}</h3><p dir={lang==='ur'?'rtl':'auto'}>{config.greetings[lang]||config.greetings.en}</p><div className="assistant-prompts">{prompts.map(p=><button type="button" onClick={()=>send(p)} disabled={busy||!ready} key={p}>{p}<span>↗</span></button>)}</div></div>}
    {messages.map((m,i)=><Message key={m.id||i} item={m} onSupport={()=>setSupportOpen(true)}/>)}
    {tickets.map(t=><Ticket key={t.id} ticket={t}/>)}
    {busy&&<div className="assistant-thinking"><span className="assistant-mini"><Icon name="spark" size={15}/></span><div><span className="assistant-dots"><i/><i/><i/></span><small>{ui.thinking}</small></div></div>}
    {supportOpen&&<form className="assistant-support-form" onSubmit={createTicket}><strong>Send a human support request</strong><p>A staff member can reply here. This is not live chat with an agent.</p>{!isAuthenticated&&<label>Email<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required maxLength={254} placeholder="you@example.com"/></label>}<label>Describe the issue<textarea rows={3} value={issue} onChange={e=>setIssue(e.target.value)} required maxLength={2000} placeholder="How can support help?"/></label><div><button type="submit" disabled={busy||!issue.trim()}>Send request</button><button type="button" onClick={()=>setSupportOpen(false)} disabled={busy}>Cancel</button></div></form>}
    {error&&<div className="assistant-error" role="alert">{error}</div>}<div ref={bottom}/>
   </div>
   <div className="assistant-bottom-actions">{config.allow_human_support&&<button type="button" onClick={()=>setSupportOpen(v=>!v)} disabled={busy||!ready}>{ui.support}</button>}{tickets.length>0&&<button type="button" onClick={()=>loadHistory(session)} disabled={busy}>Refresh replies</button>}{session.conversation_id&&<button type="button" onClick={deleteChat} disabled={busy}>{ui.delete}</button>}</div>
   <form className="assistant-composer" onSubmit={e=>{e.preventDefault();send(message)}}><input ref={input} value={message} onChange={e=>setMessage(e.target.value)} dir="auto" placeholder={ui.ask} aria-label={ui.ask} maxLength={1000} disabled={busy||!ready}/><button type="submit" disabled={busy||!ready||!message.trim()} title={ui.send} aria-label={ui.send}><Icon name="send" size={19}/></button></form>
   <div className="assistant-privacy"><Icon name="lock" size={12}/><span>{ui.privacy}</span></div>
  </section>}
  <button className="assistant-launcher" type="button" onClick={()=>setOpen(v=>!v)} aria-label={open?'Close shopping assistant':'Open shopping assistant'} aria-expanded={open}>{open?<Icon name="close" size={25}/>:<><Icon name="chat" size={25}/><span>Ask AI</span></>}</button>
 </div>
}
