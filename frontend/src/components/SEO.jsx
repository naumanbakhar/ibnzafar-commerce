import { Helmet } from 'react-helmet-async'

import {useStoreSettings} from '../store/StoreProvider'
const SITE_URL = window.location.origin
const DEFAULT_IMAGE = ''
const DEFAULT_DESCRIPTION = "Discover a marketplace for electronics, fashion, beauty and more."

export default function SEO({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  product = null,
  breadcrumbs = null,
}) {
  const {store_name:SITE_NAME}=useStoreSettings()
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Pakistan's Online Store`
  const metaDescription = description || DEFAULT_DESCRIPTION
  const metaImage = image || DEFAULT_IMAGE
  const metaUrl = window.location.href
  const metaKeywords = keywords || 'online shopping pakistan, ecommerce, buy online, electronics, fashion, beauty'

  const productSchema = product ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "image": product.image_url || metaImage,
    "description": product.description || metaDescription,
    "sku": product.sku || `IZ-${product.id}`,
    "brand": { "@type": "Brand", "name": SITE_NAME },
    "offers": {
      "@type": "Offer",
      "url": `${SITE_URL}/product/${product.slug}`,
      "priceCurrency": "PKR",
      "price": product.discount_price ?? product.price,
      "availability": product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": { "@type": "Organization", "name": SITE_NAME },
    },
    ...(product.rating > 0 && product.review_count > 0 && {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": product.rating,
        "reviewCount": product.review_count,
      }
    }),
  } : null

  const breadcrumbSchema = breadcrumbs ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((b, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": b.name,
      "item": b.url.startsWith('http') ? b.url : `${SITE_URL}${b.url}`,
    })),
  } : null

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": SITE_NAME,
    "url": SITE_URL,

  }

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      <link rel="canonical" href={metaUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={metaImage} />
      <meta property="og:url" content={metaUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_PK" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={metaImage} />
      <meta name="robots" content="index, follow, max-image-preview:large" />
      <meta name="author" content={SITE_NAME} />
      <script type="application/ld+json">{JSON.stringify(organizationSchema)}</script>
      {productSchema && (
        <script type="application/ld+json">{JSON.stringify(productSchema)}</script>
      )}
      {breadcrumbSchema && (
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      )}
    </Helmet>
  )
}
