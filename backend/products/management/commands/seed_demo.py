from pathlib import Path
from django.core.management.base import BaseCommand
from django.core.files import File
from django.conf import settings
from django.db import transaction
from products.models import StoreSettings, Product, Category, Brand, ProductPlacement, NavbarItem, Banner

class Command(BaseCommand):
    help = 'Create a small, clearly illustrative catalog; never overwrite existing listings.'
    @transaction.atomic
    def handle(self, *args, **options):
        assets = settings.BASE_DIR / 'demo_assets'
        def add_image(instance, field, name):
            if not getattr(instance, field):
                with (assets / name).open('rb') as f:
                    getattr(instance, field).save(name, File(f), save=True)
        s = StoreSettings.current()
        add_image(s, 'hero_image', 'hero.png')
        brand, _ = Brand.objects.get_or_create(name='Ibn E Zafar Collection')
        catalog = [
            ('Electronics','Studio Wireless Headphones','headphones.png',8990,7490,'A clean, modern over-ear headphone concept for the demo catalog.'),
            ('Fashion','Everyday Structured Handbag','bag.png',6500,5490,'A versatile tan handbag with a structured silhouette.'),
            ('Beauty','Botanical Facial Serum','serum.png',2400,1990,'An illustrative skincare product in an amber glass bottle.'),
        ]
        for i,(cat,name,image,price,discount,desc) in enumerate(catalog,1):
            category,_=Category.objects.get_or_create(name=cat, defaults={'display_order':i*10,'show_in_navbar':True})
            add_image(category,'image',image)
            p,created=Product.objects.get_or_create(name=name, defaults={'category':category,'brand':brand,'price':price,'discount_price':discount,'stock':25,'is_featured':True,'description':desc,'short_description':desc})
            if created:
                add_image(p,'image',image)
            ProductPlacement.objects.get_or_create(product=p,page='homepage',section='products_row_1',defaults={'position':i,'row':1})
            NavbarItem.objects.get_or_create(label=cat, defaults={'category':category,'link_type':'category','display_order':i*10})
        NavbarItem.objects.get_or_create(label='All products', defaults={'link_type':'page','page_url':'/products','display_order':1})
        self.stdout.write(self.style.SUCCESS('Demo catalog is ready. Create your administrator using createsuperuser.'))
