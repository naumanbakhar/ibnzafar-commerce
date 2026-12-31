from django.contrib.sitemaps import Sitemap
from .models import Product, Category
from .seo_views import PUBLIC_PAGES, indexing_enabled


class ProductSitemap(Sitemap):
    changefreq = 'daily'
    priority = 0.9

    def items(self):
        return Product.objects.filter(is_active=True, category__is_active=True).order_by('-updated_at') if indexing_enabled() else Product.objects.none()

    def lastmod(self, obj):
        return obj.updated_at

    def location(self, obj):
        return f'/product/{obj.slug}'


class CategorySitemap(Sitemap):
    changefreq = 'weekly'
    priority = 0.8

    def items(self):
        return Category.objects.filter(is_active=True, products__is_active=True).distinct().order_by('display_order', 'name') if indexing_enabled() else Category.objects.none()

    def location(self, obj):
        return f'/category/{obj.slug}'


class StaticPagesSitemap(Sitemap):
    changefreq = 'monthly'
    priority = 0.5

    def items(self):
        return list(PUBLIC_PAGES) if indexing_enabled() else []

    def location(self, item):
        return item
