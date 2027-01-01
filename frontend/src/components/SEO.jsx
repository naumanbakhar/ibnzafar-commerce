import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import { useStoreSettings } from '../store/StoreProvider'

const pages = {
  '/': ['Online Shopping in Pakistan', 'Browse electronics, fashion, beauty and everyday essentials at Ibn E Zafar. Explore the marketplace, product details and store policies.'],
  '/products': ['Shop All Products', 'Browse the Ibn E Zafar online catalog, product details, prices and availability in Pakistan.'],
  '/categories': ['Shop by Category', 'Discover the Ibn E Zafar marketplace by category.'],
  '/contact': ['Contact & Customer Support', 'Find contact and customer support information for Ibn E Zafar.'],
  '/shipping': ['Shipping Information', 'Read the Ibn E Zafar shipping policy and delivery information.'],
  '/returns': ['Returns Policy', 'Read the Ibn E Zafar return policy.'],
  '/faq': ['Frequently Asked Questions', 'Find answers about shopping and customer support.'],
}
const tracking = new Set(['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'])
const plain = (value, max=160) => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0,max)
const safeUrl = value => {
  if (!value) return ''
  try {
    const parsed = new URL(value, window.location.origin)
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : ''
  } catch { return '' }
}

export default function SEO({ title, description, image, type='website', product=null, breadcrumbs=null, noindex=false }) {
  const settings = useStoreSettings()
  const name = settings.store_name || 'Ibn E Zafar'
  const { pathname, search } = useLocation()
  const path = pathname.replace(/\/+$/, '') || '/'
  const params = new URLSearchParams(search)
  const page = params.get('page') || '1'
  const cleanPagination = /^\d{1,6}$/.test(page) && Number(page) >= 1 && [...params.keys()].every(k => k==='page' || tracking.has(k))
  // The server sets this independent of the current route. Missing marker fails closed.
  const indexingEnabled = document.querySelector('meta[name="ibnzafar-indexing-mode"]')?.content === 'enabled'
  const indexable = indexingEnabled && !noindex && (Boolean(pages[path]) || Boolean(product) || (path.startsWith('/category/') && Boolean(breadcrumbs))) &&
    (path !== '/products' || cleanPagination)
  const canonical = safeUrl(path + (path==='/products' && cleanPagination && Number(page)>1 ? '?page='+Number(page) : ''))
  const fullTitle = plain(title || pages[path]?.[0] || 'Store',100) + (path==='/products' && cleanPagination && Number(page)>1 ? ' – Page '+Number(page) : '') + ' | ' + name
  const desc = plain(description || pages[path]?.[1] || 'Browse the Ibn E Zafar marketplace.')
  const socialImage = safeUrl(image || (path==='/' ? settings.hero_image : ''))
  const origin = window.location.origin
  const schema = product && indexable ? {
    '@context': 'https://schema.org', '@type': 'Product',
    name: product.name, description: plain(product.description || product.short_description || product.name, 5000),
    ...(product.sku ? {sku: product.sku}:{}), ...(socialImage ? {image:[socialImage]}:{}),
    ...(product.brand_name ? {brand:{'@type':'Brand',name:product.brand_name}}:{}),
    offers: {'@type': 'Offer', url: canonical, priceCurrency: 'PKR',
      price: product.discount_price == null || product.discount_price === '' ? product.price : product.discount_price,
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'}
  } : null
  const crumbs = breadcrumbs && indexable ? {
    '@context':'https://schema.org','@type':'BreadcrumbList',
    itemListElement:breadcrumbs.map((b,i)=>({'@type':'ListItem',position:i+1,name:b.name,item:safeUrl(b.url)}))
  } : null
  const org = path==='/' && indexable ? {'@context':'https://schema.org','@type':'Organization',name,url:origin+'/'} : null
  const site = path==='/' && indexable ? {'@context':'https://schema.org','@type':'WebSite',name,url:origin+'/'} : null
  const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
  return <Helmet>
    <title>{fullTitle}</title>
    <meta name="description" content={desc} />
    <meta name="robots" content={indexable?'index, follow, max-image-preview:large':'noindex, follow'} />
    {indexable && <link rel="canonical" href={canonical}/>}
    <meta property="og:type" content={type}/>
    <meta property="og:title" content={fullTitle}/>
    <meta property="og:description" content={desc}/>
    <meta property="og:site_name" content={name}/>
    <meta property="og:locale" content="en_PK"/>
    {indexable && <meta property="og:url" content={canonical}/>}
    {socialImage && <meta property="og:image" content={socialImage}/>}
    <meta name="twitter:card" content={socialImage?'summary_large_image':'summary'}/>
    <meta name="twitter:title" content={fullTitle}/>
    <meta name="twitter:description" content={desc}/>
    {socialImage && <meta name="twitter:image" content={socialImage}/>}
    {[schema,crumbs,org,site].filter(Boolean).map((item,i)=><script key={i} type="application/ld+json">{json(item)}</script>)}
  </Helmet>
}
