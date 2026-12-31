from django.test import TestCase, RequestFactory, override_settings
from .models import Category, Product
from .seo_views import storefront_metadata, seo_html, robots_txt
from .sitemaps import ProductSitemap, CategorySitemap, StaticPagesSitemap


@override_settings(SEO_INDEXING_ENABLED=True, ALLOWED_HOSTS=['testserver'])
class StoreSEOTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.category = Category.objects.create(name='Electronics')
        self.product = Product.objects.create(category=self.category, name='Test headphones', price=1000, stock=3)
        self.empty = Category.objects.create(name='Empty category')
        self.hidden = Category.objects.create(name='Hidden', is_active=False)
        Product.objects.create(category=self.hidden, name='Hidden item', price=10)
        self.inactive = Product.objects.create(category=self.category, name='Unpublished item', price=10, is_active=False)

    def meta(self, path):
        return storefront_metadata(self.factory.get(path))

    def test_product_metadata_and_canonical(self):
        result = self.meta('/product/' + self.product.slug + '/?utm_source=demo')
        self.assertEqual(result['status'], 200)
        self.assertEqual(result['canonical'], 'http://testserver/product/' + self.product.slug)
        schema = result['schemas'][0]
        self.assertEqual(schema['offers']['priceCurrency'], 'PKR')
        self.assertEqual(schema['offers']['price'], '1000.00')
        self.assertNotIn('aggregateRating', schema)

    def test_missing_and_private_pages(self):
        for path in ['/product/missing', '/product/' + self.inactive.slug, '/category/missing', '/unknown']:
            result = self.meta(path)
            self.assertEqual(result['status'], 404)
            self.assertTrue(result['robots'].startswith('noindex'))
        for path in ['/login', '/cart', '/seller/products', '/products?search=demo', '/category/' + self.empty.slug]:
            self.assertTrue(self.meta(path)['robots'].startswith('noindex'))

    def test_pagination_and_sitemap(self):
        self.assertEqual(self.meta('/products?page=2')['canonical'], 'http://testserver/products?page=2')
        self.assertEqual(list(ProductSitemap().items()), [self.product])
        self.assertEqual(list(CategorySitemap().items()), [self.category])
        self.assertNotIn('/login', StaticPagesSitemap().items())
        self.assertIn('/shipping', StaticPagesSitemap().items())
        self.assertEqual(ProductSitemap().location(self.product), '/product/' + self.product.slug)

    def test_safe_markup_and_staging(self):
        result = self.meta('/')
        result['title'] = '<script>alert(1)</script>'
        result['schemas'] = [{'name': '</script><script>alert(1)</script>'}]
        markup = seo_html('<html><head><title>Old</title><meta name="description" content="old"></head><body><div id="root"></div></body></html>', result)
        self.assertIn('&lt;script&gt;', markup)
        self.assertNotIn('</script><script>alert(1)</script>', markup)
        self.assertEqual(markup.count('name="description"'), 1)
        self.assertIn('id="root"', markup)
        with self.settings(SEO_INDEXING_ENABLED=False):
            self.assertTrue(self.meta('/')['robots'].startswith('noindex'))
            self.assertEqual(list(ProductSitemap().items()), [])

    def test_robots_preserves_public_resources(self):
        response = robots_txt(self.factory.get('/robots.txt'))
        self.assertIn(b'Sitemap: http://testserver/sitemap.xml', response.content)
        self.assertNotIn(b'Disallow: /static/', response.content)
