from django.http import HttpResponse
from django.views.decorators.http import require_GET


@require_GET
def robots_txt(request):
    lines = [
        'User-agent: *',
        'Allow: /',
        '',
        '# Disallow admin, auth-only pages',
        'Disallow: /admin/',
        'Disallow: /api/auth/',
        'Disallow: /api/orders/',
        'Disallow: /api/seller-products/',
        'Disallow: /api/seller-orders/',
        'Disallow: /checkout',
        'Disallow: /cart',
        '',
        '# Allow product and category pages',
        'Allow: /product/',
        'Allow: /category/',
        'Allow: /categories',
        'Allow: /products',
        '',
        f'Sitemap: {request.scheme}://{request.get_host()}/sitemap.xml',
    ]
    return HttpResponse('\n'.join(lines), content_type='text/plain')
