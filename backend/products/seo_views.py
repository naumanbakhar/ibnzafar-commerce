"""Public storefront SEO: crawler-visible metadata, accurate status codes and robots policy."""
import json
import re
from urllib.parse import urljoin, urlencode, urlsplit
from django.conf import settings
from decouple import config
from django.http import HttpResponse
from django.utils.html import escape, strip_tags
from django.views.decorators.http import require_safe
from .models import Category, Product, StoreSettings

PUBLIC_PAGES = {
    '/': ("Online Shopping in Pakistan", "Browse electronics, fashion, beauty and everyday essentials at Ibn E Zafar. Explore the marketplace, product details and store policies."),
    '/products': ("Shop All Products", "Browse the Ibn E Zafar online catalog. Explore product details, prices and availability in Pakistan."),
    '/categories': ("Shop by Category", "Explore the Ibn E Zafar marketplace by category and discover products that suit your needs."),
    '/contact': ("Contact & Customer Support", "Find contact and customer support information for Ibn E Zafar."),
    '/shipping': ("Shipping Information", "Read the Ibn E Zafar shipping policy and delivery information."),
    '/returns': ("Returns Policy", "Read the Ibn E Zafar return policy and how to request support."),
    '/faq': ("Frequently Asked Questions", "Find answers about shopping, orders and customer support at Ibn E Zafar."),
}
PRIVATE_PAGES = {'/login', '/register', '/cart', '/checkout', '/orders', '/profile', '/become-seller',
                 '/buyer', '/buyer/orders', '/buyer/profile', '/seller', '/seller/products',
                 '/seller/add-product', '/seller/orders'}


def clean_text(value, limit=160):
    return ' '.join(strip_tags(str(value or '')).split())[:limit].strip()


def image_url(request, field):
    if not field:
        return ''
    try:
        url = request.build_absolute_uri(field.url)
        return url if urlsplit(url).scheme in ('https', 'http') else ''
    except (ValueError, AttributeError):
        return ''


def indexing_enabled():
    return getattr(settings, 'SEO_INDEXING_ENABLED', config('SEO_INDEXING_ENABLED', default=False, cast=bool))


@require_safe
def robots_txt(request):
    # Keep public SPA assets and public catalog APIs crawlable for rendering.
    # Private storefront pages emit noindex rather than hiding the directive behind robots rules.
    lines = ['User-agent: *', 'Disallow: /admin/', 'Disallow: /api/auth/',
             'Disallow: /api/orders/', 'Disallow: /api/seller-',
             'Disallow: /api/chatbot/', '',
             f"Sitemap: {request.build_absolute_uri('/sitemap.xml')}", '']
    return HttpResponse('\n'.join(lines), content_type='text/plain; charset=utf-8')


def storefront_metadata(request):
    """Return metadata derived only from public, active catalog records."""
    path = request.path.rstrip('/') or '/'
    store = StoreSettings.objects.filter(pk=1).first()
    name = clean_text(store.store_name if store else 'Ibn E Zafar', 100) or 'Ibn E Zafar'
    heading, description = PUBLIC_PAGES.get(path, ('Store', 'Browse products at Ibn E Zafar.'))
    canonical_path = path
    indexable = path in PUBLIC_PAGES
    status = 200
    img = image_url(request, store.hero_image) if store and path == '/' else ''
    schemas = []
    origin = request.build_absolute_uri('/')
    if path == '/':
        schemas = [
            {'@context': 'https://schema.org', '@type': 'WebSite', 'name': name, 'url': origin},
            {'@context': 'https://schema.org', '@type': 'Organization', 'name': name, 'url': origin},
        ]

    product_match = re.fullmatch(r'/product/([\w-]+)', path)
    category_match = re.fullmatch(r'/category/([\w-]+)', path)
    if product_match:
        product = Product.objects.filter(slug=product_match.group(1), is_active=True,
                                         category__is_active=True).select_related('category', 'brand').first()
        if product:
            heading = clean_text(product.meta_title or product.name, 100)
            description = clean_text(product.meta_description or product.short_description or product.description
                                     or f'View {product.name}, pricing and availability at {name}.')
            img = image_url(request, product.image)
            indexable = True
            prod = {'@context': 'https://schema.org', '@type': 'Product', 'name': product.name,
                    'sku': product.sku, 'description': clean_text(product.description or product.short_description or product.name, 5000),
                    'offers': {'@type': 'Offer', 'url': request.build_absolute_uri(path),
                               'priceCurrency': 'PKR', 'price': str(product.final_price),
                               'availability': 'https://schema.org/InStock' if product.in_stock else 'https://schema.org/OutOfStock'}}
            if img:
                prod['image'] = [img]
            if product.brand and product.brand.is_active:
                prod['brand'] = {'@type': 'Brand', 'name': product.brand.name}
            schemas = [prod, breadcrumb(request, [('Home', '/'), ('Products', '/products'),
                       (product.category.name, f'/category/{product.category.slug}'), (product.name, path)])]
        else:
            status = 404
    elif category_match:
        category = Category.objects.filter(slug=category_match.group(1), is_active=True).first()
        if category:
            heading = clean_text(category.meta_title or f'Shop {category.name} Online', 100)
            description = clean_text(category.meta_description or category.description
                                     or f'Explore {category.name} products at {name} in Pakistan.')
            img = image_url(request, category.image)
            indexable = Product.objects.filter(category=category, is_active=True).exists()
            schemas = [breadcrumb(request, [('Home', '/'), ('Categories', '/categories'), (category.name, path)])]
        else:
            status = 404
    elif path not in PUBLIC_PAGES and path not in PRIVATE_PAGES:
        status = 404

    # Search/sort/filter URLs should not multiply indexed duplicates; allow ordinary catalog pagination.
    if path == '/products':
        query_keys = set(request.GET) - {'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'}
        page = request.GET.get('page', '1')
        if query_keys - {'page'} or not page.isdecimal() or len(page) > 6 or int(page) < 1:
            indexable = False
        elif int(page) > 1:
            canonical_path += '?' + urlencode({'page': int(page)})
            heading += f' – Page {int(page)}'
    # All unknown/missing pages return a real 404 and noindex.
    if status == 404:
        heading, description, indexable, schemas = 'Page not found', 'This page is not available. Browse the marketplace.', False, []
    indexable = indexable and indexing_enabled()
    canonical = request.build_absolute_uri(canonical_path) if indexable else ''
    title = f'{heading} | {name}'
    return {'title': title, 'description': clean_text(description), 'canonical': canonical,
            'robots': 'index, follow, max-image-preview:large' if indexable else 'noindex, follow',
            'image': img, 'name': name, 'status': status, 'schemas': schemas}


def breadcrumb(request, entries):
    return {'@context': 'https://schema.org', '@type': 'BreadcrumbList',
            'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': name,
                                 'item': request.build_absolute_uri(path)}
                                for i, (name, path) in enumerate(entries, start=1)]}


def seo_html(index, metadata):
    """Replace only existing SEO tags, preserving scripts, CSP and the application root."""
    # Tags are generated from trusted templates; all database text and URL values are escaped.
    index = re.sub(r'<title\b[^>]*>.*?</title>', '', index, flags=re.I | re.S)
    index = re.sub(r'<meta\b[^>]*(?:name=["\'](?:description|robots|keywords|twitter:[^"\']+)["\']|property=["\']og:[^"\']+["\'])[^>]*>', '', index, flags=re.I)
    index = re.sub(r'<link\b[^>]*rel=["\']canonical["\'][^>]*>', '', index, flags=re.I)
    def tag(kind, key, value):
        return f'<meta {kind}="{escape(key)}" content="{escape(value)}" data-rh="true">'
    title = metadata['title']
    description = metadata['description']
    tags = [f'<title>{escape(title)}</title>', tag('name', 'description', description),
            tag('name', 'robots', metadata['robots']), tag('property', 'og:title', title),
            tag('property', 'og:description', description), tag('property', 'og:site_name', metadata['name']),
            tag('property', 'og:type', 'product' if any(s.get('@type') == 'Product' for s in metadata['schemas']) else 'website'),
            tag('property', 'og:locale', 'en_PK'), tag('name', 'twitter:card', 'summary_large_image' if metadata['image'] else 'summary'),
            tag('name', 'twitter:title', title), tag('name', 'twitter:description', description)]
    # Preserve the server's global indexing policy across React client-side navigation.
    mode = 'enabled' if indexing_enabled() else 'disabled'
    tags.append(f'<meta name="ibnzafar-indexing-mode" content="{mode}">')
    # Search Console's ownership token is public metadata, supplied by the site owner.
    # Do not mark it data-rh: client-side Helmet must not remove ownership verification.
    verification = config('GOOGLE_SITE_VERIFICATION', default='').strip()
    if re.fullmatch(r'[A-Za-z0-9_\-]{1,200}', verification):
        tags.append(f'<meta name="google-site-verification" content="{escape(verification)}">')
    if metadata['canonical']:
        tags += [f'<link rel="canonical" href="{escape(metadata["canonical"])}" data-rh="true">',
                 tag('property', 'og:url', metadata['canonical'])]
    if metadata['image']:
        tags += [tag('property', 'og:image', metadata['image']), tag('name', 'twitter:image', metadata['image'])]
    if metadata['canonical']:
        for schema in metadata['schemas']:
            payload = json.dumps(schema, ensure_ascii=True).replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
            tags.append(f'<script type="application/ld+json" data-rh="true">{payload}</script>')
    return index.replace('</head>', '\n'.join(tags) + '\n</head>', 1)
