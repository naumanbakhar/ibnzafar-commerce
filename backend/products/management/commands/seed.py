from decimal import Decimal
from django.core.management.base import BaseCommand
from products.models import Category, Brand, Product


CATEGORIES = {
    'Electronics': {
        'brand': 'Samsung',
        'products': [
            ('Galaxy S24 Ultra 512GB', 285000, 269000),
            ('iPhone 15 Pro Max 256GB', 425000, 399000),
            ('Wireless Earbuds Pro', 8500, 6999),
            ('Gaming Laptop RTX 4060', 285000, None),
            ('Smart LED TV 55" 4K', 125000, 115000),
            ('Smart Watch Series 8', 22000, 18999),
            ('Power Bank 20000mAh', 4500, 3499),
            ('USB-C Fast Charger 65W', 3500, None),
            ('Mechanical Keyboard RGB', 12000, 9999),
            ('Wireless Mouse Gaming', 4500, 3499),
            ('Bluetooth Speaker Waterproof', 7500, 5999),
            ('DSLR Camera 24MP', 165000, 149000),
            ('Action Camera 4K', 45000, 39999),
            ('Tablet 11" WiFi 128GB', 85000, None),
            ('Noise Cancelling Headphones', 35000, 29999),
            ('WiFi Router Dual Band', 8500, None),
            ('External SSD 1TB USB-C', 22000, 18999),
            ('Webcam 1080p HD', 6500, None),
            ('Drone with 4K Camera', 125000, 109000),
            ('VR Headset 3D', 65000, None),
        ]
    },
    'Clothing': {
        'brand': 'Khaadi',
        'products': [
            ('Men Cotton Casual Shirt', 3500, 2799),
            ('Women Summer Dress Floral', 5500, 4399),
            ('Denim Jeans Slim Fit', 4800, None),
            ('Winter Wool Coat Premium', 12000, 9999),
            ('Sports T-Shirt Dry Fit', 1800, None),
            ('Formal Blazer Navy Blue', 8500, 6999),
            ('Ladies Handbag Leather', 6500, 4999),
            ('Silk Scarf Printed', 2200, None),
            ('Kids Cartoon T-Shirt', 1200, 899),
            ('Men Formal Shoes Black', 5500, 4299),
            ('Women High Heels Party', 4500, None),
            ('Unisex Hoodie Fleece', 3800, 2999),
            ('Cotton Pajama Set', 2800, None),
            ('Sports Track Suit', 5500, 4499),
            ('Polo Shirt Pique Cotton', 2500, None),
            ('Winter Sweater Knitted', 4200, 3499),
            ('Summer Shorts Beach', 1500, None),
            ('Tank Top Cotton', 900, 699),
            ('Rain Jacket Waterproof', 6500, None),
            ('Traditional Kurta Embroidered', 5800, 4799),
        ]
    },
    'Beauty': {
        'brand': 'Nivea',
        'products': [
            ('Face Wash Gel Vitamin C', 850, 699),
            ('Moisturizer SPF 50 Sunscreen', 1200, None),
            ('Anti-Aging Serum Retinol', 3500, 2799),
            ('Lipstick Matte Long Lasting', 950, None),
            ('Eyeshadow Palette 12 Colors', 2200, 1799),
            ('Foundation Liquid Full Coverage', 2500, None),
            ('Hair Shampoo Anti-Dandruff', 750, 599),
            ('Hair Oil Argan Nourishing', 850, None),
            ('Nail Polish Set 6 Colors', 1100, None),
            ('Perfume Spray Luxury 100ml', 4500, 3599),
            ('Face Mask Sheet Pack of 5', 650, None),
            ('Body Lotion Hydrating', 950, 799),
            ('Makeup Brush Set 10pcs', 1800, 1399),
            ('Kajal Eyeliner Waterproof', 450, None),
            ('Blush Powder Natural', 900, None),
            ('Facial Cleanser Foam', 800, 649),
            ('Hair Straightener Ceramic', 3500, 2799),
            ('Beard Oil Men Grooming', 750, None),
            ('Sunscreen Lotion SPF 100', 1500, None),
            ('Lip Balm Moisturizing', 250, 199),
        ]
    },
    'Food': {
        'brand': 'National',
        'products': [
            ('Basmati Rice 5kg Premium', 3200, 2899),
            ('Wheat Flour Atta 10kg', 1500, None),
            ('Cooking Oil Sunflower 5L', 2800, 2499),
            ('Red Lentils Masoor 1kg', 350, None),
            ('Chickpeas Chana 1kg', 400, None),
            ('White Sugar 1kg', 180, None),
            ('Black Tea Leaves 500g', 850, None),
            ('Green Tea 100 Bags', 650, 549),
            ('Mixed Dry Fruits 500g', 2200, None),
            ('Honey Pure 500g', 1800, 1499),
            ('Olive Oil Extra Virgin 1L', 2500, 2199),
            ('Dates Ajwa 500g', 1200, None),
            ('Almonds Badam 500g', 1800, None),
            ('Cashew Nuts Kaju 250g', 1500, 1299),
            ('Pistachio 250g', 2200, None),
            ('Raisins Kishmish 500g', 950, None),
            ('Garam Masala 100g', 250, None),
            ('Red Chilli Powder 200g', 450, None),
            ('Turmeric Powder Haldi 200g', 350, 279),
            ('Cumin Seeds Zeera 200g', 550, None),
        ]
    },
    'Furniture': {
        'brand': 'Interwood',
        'products': [
            ('3-Seater Fabric Sofa', 45000, 39999),
            ('Wooden King Bed Frame', 65000, 54999),
            ('6-Seater Dining Table Set', 85000, None),
            ('Office Chair Ergonomic', 18000, 14999),
            ('Coffee Table Modern', 12000, None),
            ('Study Desk Wooden', 15000, 12999),
            ('Wardrobe 3 Door Sliding', 55000, 47999),
            ('TV Console Cabinet', 22000, None),
            ('Bookshelf 5 Tier', 9500, 7999),
            ('Bedside Table Pair', 12000, None),
            ('Recliner Chair Leather', 35000, 29999),
            ('Shoe Rack 4 Tier', 6500, None),
            ('Dressing Table with Mirror', 22000, 18999),
            ('Sofa Cum Bed Convertible', 55000, None),
            ('Patio Outdoor Set', 45000, 38999),
            ('Bar Stool Set of 2', 12000, None),
            ('Swing Chair Rattan', 18000, 14999),
            ('Kids Study Table', 8500, None),
            ('Storage Ottoman', 5500, 4499),
            ('Floor Lamp Modern', 4500, None),
        ]
    },
    'Agriculture': {
        'brand': 'Engro',
        'products': [
            ('Organic Fertilizer 10kg', 2800, 2399),
            ('Wheat Seeds High Yield 5kg', 1500, None),
            ('Rice Seeds Basmati 5kg', 1800, 1599),
            ('Drip Irrigation Kit', 8500, None),
            ('Water Sprinkler Set', 3500, 2999),
            ('Garden Tools Kit 10pcs', 4500, None),
            ('Pesticide Sprayer 5L', 3200, 2799),
            ('Hand Trowel Steel', 450, None),
            ('Pruning Shears Sharp', 1200, 999),
            ('Garden Hose 30m', 2800, None),
            ('Compost Bin Organic', 3500, None),
            ('Seed Starter Tray', 850, 699),
            ('Greenhouse Net Shade', 5500, None),
            ('Mulch Film Roll', 1800, 1499),
            ('Farming Hoe Tool', 950, None),
            ('Wheelbarrow Heavy Duty', 6500, 5499),
            ('Water Pump Solar', 22000, None),
            ('Soil pH Meter', 2200, 1799),
            ('Bird Net Protection', 1500, None),
            ('Plant Growth LED Light', 4500, 3799),
        ]
    },
    'Animals': {
        'brand': 'Pedigree',
        'products': [
            ('Dog Food Premium 10kg', 5500, 4799),
            ('Cat Food Dry 5kg', 3800, None),
            ('Bird Seeds Mix 2kg', 850, 699),
            ('Fish Food Flakes 500g', 650, None),
            ('Pet Collar Leather', 1200, 999),
            ('Dog Leash Strong', 1500, None),
            ('Cat Litter Box Covered', 3500, 2999),
            ('Pet Bed Soft Large', 4500, None),
            ('Aquarium Tank 20L', 8500, 7499),
            ('Bird Cage Steel', 5500, None),
            ('Pet Grooming Brush', 850, 699),
            ('Dog Toy Chew', 650, None),
            ('Cat Scratch Post', 2500, 1999),
            ('Pet Water Fountain', 3500, None),
            ('Fish Tank Filter', 2200, 1799),
            ('Pet Carrier Bag', 2800, None),
            ('Rabbit Hutch Wooden', 6500, 5499),
            ('Pet Shampoo Gentle', 750, None),
            ('Dog Training Pads 50pcs', 1800, 1499),
            ('Pet Nail Clipper', 550, None),
        ]
    },
}

DESCRIPTION = """Premium quality {name} from Ibn E Zafar — Pakistan's trusted online store.

✅ 100% Original Product
✅ Cash on Delivery Available All Over Pakistan
✅ 7-Day Return & Refund Policy
✅ Fast Delivery in 2-4 Business Days
✅ Secure Packaging

Order now and pay when you receive! Free delivery on orders over Rs 2000."""


class Command(BaseCommand):
    help = 'Seed database with 20 products per category'

    def handle(self, *args, **kwargs):
        # Clear old data
        Product.objects.all().delete()
        Category.objects.all().delete()
        Brand.objects.all().delete()

        total = 0
        for cat_name, data in CATEGORIES.items():
            category = Category.objects.create(
                name=cat_name,
                description=f"Shop premium {cat_name.lower()} at Ibn E Zafar"
            )

            brand, _ = Brand.objects.get_or_create(
                name=data['brand'],
                defaults={'slug': data['brand'].lower()}
            )

            for i, (name, price, discount) in enumerate(data['products']):
                Product.objects.create(
                    category=category,
                    brand=brand,
                    name=name,
                    short_description=f"Premium {name} — best price in Pakistan",
                    description=DESCRIPTION.format(name=name),
                    price=Decimal(str(price)),
                    discount_price=Decimal(str(discount)) if discount else None,
                    stock=30 + i * 2,
                    low_stock_threshold=5,
                    is_active=True,
                    is_featured=i < 5,
                    sold_count=max(0, 250 - i * 10),
                    views_count=max(50, 800 - i * 20),
                    rating=Decimal(str(4.5 - (i % 5) * 0.1)),
                    review_count=20 - (i % 10),
                    weight=Decimal('0.5') + Decimal(i) / 10,
                )
                total += 1

        self.stdout.write(self.style.SUCCESS(
            f'\n✅ Seeding complete!\n'
            f'   📦 Categories: {len(CATEGORIES)}\n'
            f'   🏷️  Brands: 7\n'
            f'   🛍️  Products: {total} (20 per category)\n'
        ))
