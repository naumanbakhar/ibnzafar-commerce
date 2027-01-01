from django.contrib import admin
from django.contrib.sitemaps.views import sitemap
from products.sitemaps import ProductSitemap, CategorySitemap, StaticPagesSitemap
from products.seo_views import robots_txt, storefront_metadata, seo_html

sitemaps = {
    'products': ProductSitemap,
    'categories': CategorySitemap,
    'static': StaticPagesSitemap,
}
from django.urls import path, include
from django.views.generic import RedirectView
from django.conf import settings
from django.conf.urls.static import static

from . import admin_dashboard
urlpatterns = [
    # Handle the slashless admin URL before the storefront SPA catch-all.
    path('admin', RedirectView.as_view(url='/admin/', permanent=False, query_string=True)),
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('products.urls')),
    path('api/chatbot/', include('chatbot.urls')),
    path('api/', include('orders.urls')),
# SEO
    path('sitemap.xml', sitemap, {'sitemaps': sitemaps}, name='sitemap'),
    path('robots.txt', robots_txt, name='robots'),

]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Dashboard customization and storefront SPA served by Django after the build.
from django.http import HttpResponse, HttpResponseNotFound
from django.urls import re_path
def storefront(request):
    index = settings.BASE_DIR / 'static' / 'spa' / 'index.html'
    if not index.exists():
        return HttpResponse('Storefront build not found. Run npm install && npm run build in frontend.', status=503)
    metadata = storefront_metadata(request)
    response = HttpResponse(seo_html(index.read_text(encoding='utf-8'), metadata),
                            content_type='text/html', status=metadata['status'])
    response['X-Robots-Tag'] = metadata['robots']
    response['Cache-Control'] = 'no-cache'
    response['Content-Security-Policy'] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https:; font-src 'self'; connect-src 'self'; "
        "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
    )
    response['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=(), payment=()'
    return response
urlpatterns += [re_path(r'^(?!api/|admin/|static/|media/).*$' , storefront)]
