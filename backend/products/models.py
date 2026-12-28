from django.db import models
from django.conf import settings
from django.utils.text import slugify
from django.core.validators import MinValueValidator
import uuid


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True, blank=True)
    image = models.ImageField(upload_to='categories/', blank=True, null=True)
    description = models.TextField(blank=True)
    parent = models.ForeignKey(
        'self', on_delete=models.CASCADE,
        null=True, blank=True,
        related_name='subcategories'
    )
    display_order = models.PositiveIntegerField(
        default=100,
        help_text='Lower number = appears first in the navbar (e.g., 10, 20, 30...)'
    )
    show_in_navbar = models.BooleanField(
        default=True,
        help_text='Show this category in the top navigation bar'
    )
    # SEO fields
    meta_title = models.CharField(max_length=200, blank=True, help_text='Browser tab title (60 chars ideal)')
    meta_description = models.CharField(max_length=300, blank=True, help_text='Google search snippet (155 chars ideal)')
    meta_keywords = models.CharField(max_length=300, blank=True, help_text='Comma-separated keywords')

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.parent.name} → {self.name}" if self.parent else self.name

class Brand(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True, blank=True)
    logo = models.ImageField(upload_to='brands/', blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, related_name='products', on_delete=models.CASCADE)
    subcategory = models.ForeignKey(
        Category, related_name='subcategory_products',
        on_delete=models.SET_NULL, null=True, blank=True
    )
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True)
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='products_sold',
        help_text='Seller who owns this product (null = admin product)'
    )

    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True, blank=True)
    sku = models.CharField(max_length=50, unique=True, blank=True)
    description = models.TextField(blank=True)
    short_description = models.CharField(max_length=300, blank=True)

    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    discount_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    stock = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)

    image = models.ImageField(upload_to='products/', blank=True, null=True)
    image2 = models.ImageField(upload_to='products/', blank=True, null=True)
    image3 = models.ImageField(upload_to='products/', blank=True, null=True)

    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    is_new_arrival = models.BooleanField(default=True)

    weight = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    views_count = models.PositiveIntegerField(default=0)
    sold_count = models.PositiveIntegerField(default=0)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    review_count = models.PositiveIntegerField(default=0)

    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.CharField(max_length=300, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['category', 'is_active']),
            models.Index(fields=['-sold_count']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            counter = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        if not self.sku:
            self.sku = f"IZ-{self.category_id or 0}-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.discount_price is not None and (self.discount_price < 0 or self.discount_price >= self.price):
            raise ValidationError({"discount_price": "Enter a nonnegative discount price below regular price."})
        if self.subcategory_id and self.subcategory.parent_id != self.category_id:
            raise ValidationError({"subcategory": "Subcategory must belong to the selected category."})

    @property
    def final_price(self):
        return self.discount_price if self.discount_price is not None else self.price

    @property
    def discount_percent(self):
        if self.discount_price and self.price > 0:
            return round((1 - float(self.discount_price) / float(self.price)) * 100)
        return 0

    @property
    def in_stock(self):
        return self.stock > 0

    def __str__(self):
        return self.name



class Banner(models.Model):
    """Homepage hero slider banners — manage from Django admin."""
    # Content
    title = models.CharField(max_length=200, default='Shop Smarter with')
    highlight = models.CharField(max_length=100, blank=True, default='Ibn E Zafar',
                                 help_text='Highlighted word(s) in the title')
    badge_text = models.CharField(max_length=100, blank=True, default="🇵🇰 Pakistan's Trusted Store")
    subtitle = models.TextField(blank=True,
                                 default='Discover thousands of premium products across Electronics, Fashion, Beauty, Food, and more.')

    # Call-to-action buttons
    cta_text = models.CharField(max_length=50, default='Shop Now')
    cta_link = models.CharField(max_length=200, default='/products')
    cta2_text = models.CharField(max_length=50, blank=True, default='Browse Categories')
    cta2_link = models.CharField(max_length=200, blank=True, default='/products')

    # Visual
    image = models.ImageField(upload_to='banners/', blank=True, null=True,
                               help_text='Optional background image (overrides gradient if set)')
    gradient_from = models.CharField(max_length=20, default='#4338ca', help_text='Hex color, e.g. #4338ca')
    gradient_via = models.CharField(max_length=20, blank=True, default='#4f46e5', help_text='Middle color (optional)')
    gradient_to = models.CharField(max_length=20, default='#7e22ce', help_text='Hex color, e.g. #7e22ce')
    accent_color = models.CharField(max_length=20, default='#fcd34d', help_text='Color for highlighted word')
    badge_color = models.CharField(max_length=20, default='#f59e0b', help_text='Badge background color')
    emoji = models.CharField(max_length=10, blank=True, default='🛍️', help_text='Emoji shown on the right card')

    # Features (comma-separated)
    features = models.CharField(
        max_length=300, blank=True,
        default='Free Delivery, Secure Payment, Easy Returns, 24/7 Support',
        help_text='Comma-separated: "Free Delivery, Easy Returns"'
    )

    # Display controls
    PLACEMENT_CHOICES = [
        ('homepage', '🏠 Homepage Hero (Big Slider)'),
        ('homepage_slot_1', '📌 Homepage Poster — Slot 1 (Left)'),
        ('homepage_slot_2', '📌 Homepage Poster — Slot 2 (Middle)'),
        ('homepage_slot_3', '📌 Homepage Poster — Slot 3 (Right)'),
        ('homepage_mid', '📦 Homepage Middle (Between Sections)'),
        ('category', '📂 Category Page Top'),
        ('product', '🛍️ Product Page Sidebar'),
    ]
    placement = models.CharField(
        max_length=30, choices=PLACEMENT_CHOICES, default='homepage',
        help_text='Where on the site this banner should appear'
    )
    display_order = models.PositiveIntegerField(default=0, help_text='Lower number = shown first')
    is_active = models.BooleanField(default=True)
    start_date = models.DateTimeField(null=True, blank=True, help_text='Optional: show only after this date')
    end_date = models.DateTimeField(null=True, blank=True, help_text='Optional: hide after this date')

    # Sale showcase (monetization)
    featured_product = models.ForeignKey(
        'Product', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='featured_in_banners',
        help_text='If set, shows a sale showcase card with price/discount on the right side'
    )
    sale_label = models.CharField(
        max_length=50, blank=True, default='MEGA SALE',
        help_text='e.g. "MEGA SALE", "LIMITED TIME", "FLASH DEAL"'
    )
    sale_label_color = models.CharField(
        max_length=20, blank=True, default='#dc2626',
        help_text='Background color of the sale label'
    )
    show_stock_urgency = models.BooleanField(
        default=True, help_text='Show "Only X left!" if stock is low'
    )
    show_features_fallback = models.BooleanField(
        default=True,
        help_text='If no featured product is set, show the 4 feature boxes instead'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', '-created_at']
        verbose_name = 'Homepage Banner'
        verbose_name_plural = 'Homepage Banners'

    def save(self, *args, **kwargs):
        # Auto-fill sensible defaults
        if not self.title:
            self.title = 'Shop with'
        if not self.highlight:
            self.highlight = 'Ibn E Zafar'
        if not self.badge_text:
            self.badge_text = '✨ FEATURED'
        if not self.cta_text:
            self.cta_text = 'Shop Now'
        if not self.cta_link:
            self.cta_link = '/products'
        if not self.gradient_from:
            self.gradient_from = '#051220'
        if not self.gradient_to:
            self.gradient_to = '#102a43'
        if not self.accent_color:
            self.accent_color = '#34d399'
        if not self.badge_color:
            self.badge_color = '#10b981'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.placement}] {self.title} {self.highlight}"[:60]



# ═══════════════════════════════════════════════════════════
# PROXY MODELS — for clean backend admin separation
# These DON'T create new DB tables — they share the same Product table
# ═══════════════════════════════════════════════════════════

class CompanyProduct(Product):
    """Admin/Company products only (seller = null). Shown as separate admin section."""
    class Meta:
        proxy = True
        verbose_name = 'Company Product'
        verbose_name_plural = '🏢 Company Products'


class SellerProduct(Product):
    """Products listed by external sellers (seller != null). Shown as separate admin section."""
    class Meta:
        proxy = True
        verbose_name = 'Seller Product'
        verbose_name_plural = '🏪 Seller Products'


# ═══════════════════════════════════════════════════════════
# PRODUCT PLACEMENT — Merchandising system
# Controls exactly which products appear on which page/section/row
# ═══════════════════════════════════════════════════════════

class ProductPlacement(models.Model):
    """Assign products to specific pages, sections, rows, and positions."""

    PAGE_CHOICES = [
        ('homepage', '🏠 Homepage'),
        ('category', '📂 Category Page'),
        ('product', '🛍️ Product Detail Page'),
    ]

    SECTION_CHOICES = [
        ('products_row_1', '🛒 Products Row 1 (Main Grid)'),
        ('products_row_2', '🛒 Products Row 2 (Below Promo)'),
        ('products_row_3', '🛒 Products Row 3 (Bottom)'),
        ('featured', '⭐ Featured Products'),
        ('new_arrivals', '🆕 New Arrivals'),
        ('top_selling', '🔥 Top Selling'),
        ('trending', '⚡ Trending'),
        ('related', '🔗 Related Products'),
    ]

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='placements')
    page = models.CharField(
        max_length=20, choices=PAGE_CHOICES, default='homepage',
        help_text='Which page this product appears on'
    )
    section = models.CharField(
        max_length=30, choices=SECTION_CHOICES, default='products_row_1',
        help_text='Which section on that page'
    )
    row = models.PositiveIntegerField(
        default=1,
        help_text='Row number within the section (1, 2, 3...)'
    )
    position = models.PositiveIntegerField(
        default=1,
        help_text='Position within the row (1 = first/left, 2 = second, ...)'
    )
    priority = models.IntegerField(
        default=0,
        help_text='Higher number = shown first when positions tie'
    )
    is_active = models.BooleanField(default=True)
    start_date = models.DateTimeField(null=True, blank=True, help_text='Optional: show only after this date')
    end_date = models.DateTimeField(null=True, blank=True, help_text='Optional: hide after this date')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['page', 'section', 'row', 'position', '-priority', 'created_at']
        verbose_name = '🎯 Product Placement'
        verbose_name_plural = '🎯 Product Placements (Merchandising)'
        indexes = [
            models.Index(fields=['page', 'section', 'is_active']),
            models.Index(fields=['row', 'position']),
        ]

    def __str__(self):
        return f"[{self.page}/{self.section}] R{self.row}P{self.position}: {self.product.name}"[:70]



# ═══════════════════════════════════════════════════════════
# NAVBAR ITEM — Full backend control over navbar links
# ═══════════════════════════════════════════════════════════

class NavbarItem(models.Model):
    """Every link that appears in the top category bar. Fully admin-controlled."""

    LINK_TYPE_CHOICES = [
        ('category', '📂 Category (link to a category)'),
        ('custom', '🔗 Custom URL (any link)'),
        ('page', '📄 Site Page (products, cart, etc.)'),
    ]

    PAGE_CHOICES = [
        ('/products', 'All Products'),
        ('/products?ordering=-views_count', 'Trending'),
        ('/products?ordering=-sold_count', 'Top Selling'),
        ('/products?ordering=-created_at', 'New Arrivals'),
        ('/products?ordering=price', 'Price: Low to High'),
        ('/cart', 'Cart'),
    ]

    label = models.CharField(
        max_length=50,
        help_text='Text shown in navbar (e.g., "Trending", "Sale", "New")'
    )
    icon = models.CharField(
        max_length=10, blank=True, default='',
        help_text='Optional emoji before label (e.g., 🔥, ⚡, 🆕)'
    )
    link_type = models.CharField(
        max_length=20, choices=LINK_TYPE_CHOICES, default='custom',
        help_text='How this item links to something'
    )
    category = models.ForeignKey(
        Category, on_delete=models.CASCADE, null=True, blank=True,
        help_text='Select category (only used if Link type = Category)'
    )
    custom_url = models.CharField(
        max_length=200, blank=True, default='',
        help_text='For custom URLs (e.g., /category/sale, /blog, https://...)'
    )
    page_url = models.CharField(
        max_length=200, blank=True, default='', choices=PAGE_CHOICES,
        help_text='For site pages (only used if Link type = Site Page)'
    )
    display_order = models.PositiveIntegerField(
        default=100,
        help_text='Lower number = shown first (10, 20, 30...)'
    )
    is_active = models.BooleanField(
        default=True,
        help_text='Uncheck to hide from navbar without deleting'
    )
    open_in_new_tab = models.BooleanField(
        default=False,
        help_text='Open in new browser tab (useful for external URLs)'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'label']
        verbose_name = '🧭 Navbar Item'
        verbose_name_plural = '🧭 Navbar Items (Top Bar Links)'

    def get_url(self):
        """Resolve the actual URL this item links to."""
        if self.link_type == 'category' and self.category:
            return f'/category/{self.category.slug}'
        if self.link_type == 'page' and self.page_url:
            return self.page_url
        return self.custom_url or '/products'

    def __str__(self):
        icon = f"{self.icon} " if self.icon else ""
        return f"[{self.display_order}] {icon}{self.label} → {self.get_url()}"


class StoreSettings(models.Model):
    """Single shop configuration managed by authorized Django staff."""
    store_name = models.CharField(max_length=100, default='Ibn E Zafar')
    announcement = models.CharField(max_length=180, default='Discover a better way to shop.')
    hero_title = models.CharField(max_length=120, default='Everyday essentials. Exceptional style.')
    hero_description = models.CharField(max_length=300, default='Explore a thoughtfully curated marketplace for tech, fashion and beauty.')
    hero_image = models.ImageField(upload_to='store/', blank=True)
    support_email = models.EmailField(blank=True)
    support_phone = models.CharField(max_length=30, blank=True)
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=200, validators=[MinValueValidator(0)])
    free_shipping_threshold = models.DecimalField(max_digits=10, decimal_places=2, default=2000, validators=[MinValueValidator(0)])
    cod_enabled = models.BooleanField(default=True)
    jazzcash_number = models.CharField(max_length=30, blank=True, help_text='Blank disables JazzCash checkout. Only use a verified merchant account.')
    easypaisa_number = models.CharField(max_length=30, blank=True, help_text='Blank disables EasyPaisa checkout.')
    allow_seller_applications = models.BooleanField(default=True)
    require_seller_approval = models.BooleanField(default=True)
    support_enabled = models.BooleanField(default=True)
    shipping_policy = models.TextField(default='Shipping fees are calculated at checkout. Delivery details are confirmed after ordering.')
    returns_policy = models.TextField(default='Contact our support team to request a return. Eligibility is reviewed before approval.')
    about_text = models.TextField(default='Ibn E Zafar brings useful everyday products together in one marketplace.')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Store settings'
        verbose_name_plural = 'Store settings'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]

    def __str__(self):
        return self.store_name
