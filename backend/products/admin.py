from django.contrib import admin
from django.utils.html import format_html
from django.contrib.auth import get_user_model
from .models import Category, Brand, Product, CompanyProduct, SellerProduct, Banner

User = get_user_model()


# ═══════════════════════════════════════════════════════════
# SHARED ADMIN MIXIN (avoids repeating config for both proxies)
# ═══════════════════════════════════════════════════════════
class ProductAdminBase(admin.ModelAdmin):
    list_display = ['image_tag', 'name', 'category', 'price_display',
                    'stock_display', 'sold_count', 'is_active']
    list_filter = ['category', 'is_active', 'is_featured', 'brand']
    search_fields = ['name', 'sku', 'description']
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ['views_count', 'sold_count', 'created_at', 'updated_at']
    list_per_page = 30
    fieldsets = (
        ('Basic Info', {'fields': ('name', 'slug', 'sku', 'brand', 'short_description', 'description')}),
        ('Category', {'fields': ('category', 'subcategory')}),
        ('Pricing', {'fields': ('price', 'discount_price', 'cost_price')}),
        ('Inventory', {'fields': ('stock', 'low_stock_threshold', 'weight')}),
        ('Images', {'fields': ('image', 'image2', 'image3')}),
        ('Flags', {'fields': ('is_active', 'is_featured', 'is_new_arrival')}),
        ('Stats', {'fields': ('views_count', 'sold_count', 'rating', 'review_count')}),
        ('SEO', {'fields': ('meta_title', 'meta_description')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )

    def image_tag(self, obj):
        if obj.image:
            return format_html('<img src="{}" style="width:40px;height:40px;border-radius:5px;object-fit:cover"/>', obj.image.url)
        return '—'
    image_tag.short_description = 'Image'

    def price_display(self, obj):
        if obj.discount_price:
            return format_html(
                '<span style="color:#999;text-decoration:line-through">Rs {}</span> '
                '<strong style="color:#4f46e5">Rs {}</strong>',
                obj.price, obj.discount_price
            )
        return f"Rs {obj.price}"
    price_display.short_description = 'Price'

    def stock_display(self, obj):
        if obj.stock == 0:
            color, text = '#ef4444', 'OUT'
        elif obj.stock <= obj.low_stock_threshold:
            color, text = '#f59e0b', f'{obj.stock} (low)'
        else:
            color, text = '#10b981', str(obj.stock)
        return format_html('<span style="color:{};font-weight:bold">{}</span>', color, text)
    stock_display.short_description = 'Stock'


# ═══════════════════════════════════════════════════════════
# 1. COMPANY PRODUCTS (seller = null)
# ═══════════════════════════════════════════════════════════
@admin.register(CompanyProduct)
class CompanyProductAdmin(ProductAdminBase):
    """Only shows products with seller=None (company's own inventory)."""

    def get_queryset(self, request):
        return super().get_queryset(request).filter(seller__isnull=True).select_related('category', 'brand')

    def save_model(self, request, obj, form, change):
        # Force seller = None for company products
        obj.seller = None
        super().save_model(request, obj, form, change)

    def get_fieldsets(self, request, obj=None):
        # Remove 'seller' from fieldsets for company products (not needed)
        return (
            ('Basic Info', {'fields': ('name', 'slug', 'sku', 'brand', 'short_description', 'description')}),
            ('Category', {'fields': ('category', 'subcategory')}),
            ('Pricing', {'fields': ('price', 'discount_price', 'cost_price')}),
            ('Inventory', {'fields': ('stock', 'low_stock_threshold', 'weight')}),
            ('Images', {'fields': ('image', 'image2', 'image3')}),
            ('Flags', {'fields': ('is_active', 'is_featured', 'is_new_arrival')}),
            ('Stats', {'fields': ('views_count', 'sold_count', 'rating', 'review_count')}),
            ('SEO', {'fields': ('meta_title', 'meta_description')}),
            ('Timestamps', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
        )


# ═══════════════════════════════════════════════════════════
# 2. SELLER PRODUCTS (seller != null)
# ═══════════════════════════════════════════════════════════
@admin.register(SellerProduct)
class SellerProductAdmin(ProductAdminBase):
    """Only shows products with a seller assigned."""
    list_display = ['image_tag', 'name', 'seller_email', 'category',
                    'price_display', 'stock_display', 'is_active']
    list_filter = ['seller', 'category', 'is_active', 'brand']
    fieldsets = (
        ('Seller', {'fields': ('seller',)}),
        ('Basic Info', {'fields': ('name', 'slug', 'sku', 'brand', 'short_description', 'description')}),
        ('Category', {'fields': ('category', 'subcategory')}),
        ('Pricing', {'fields': ('price', 'discount_price', 'cost_price')}),
        ('Inventory', {'fields': ('stock', 'low_stock_threshold', 'weight')}),
        ('Images', {'fields': ('image', 'image2', 'image3')}),
        ('Flags', {'fields': ('is_active', 'is_featured', 'is_new_arrival')}),
        ('Stats', {'fields': ('views_count', 'sold_count', 'rating', 'review_count')}),
        ('SEO', {'fields': ('meta_title', 'meta_description')}),
        ('Timestamps', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).filter(seller__isnull=False).select_related('category', 'brand', 'seller')

    def seller_email(self, obj):
        if not obj.seller:
            return '—'
        return format_html('<strong>{}</strong><br><small style="color:#666">{}</small>',
                           obj.seller.username, obj.seller.email)
    seller_email.short_description = 'Seller'

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        # Limit seller dropdown to actual sellers only
        if db_field.name == 'seller':
            kwargs['queryset'] = User.objects.filter(is_seller=True).order_by('username')
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def save_model(self, request, obj, form, change):
        # If creating new seller product without a seller assigned, use current admin
        if not obj.seller_id:
            obj.seller = request.user
        super().save_model(request, obj, form, change)


# ═══════════════════════════════════════════════════════════
# 3. UNREGISTER default Product (only proxies are visible now)
# ═══════════════════════════════════════════════════════════
try:
    admin.site.unregister(Product)
except admin.sites.NotRegistered:
    pass


# ═══════════════════════════════════════════════════════════
# 4. Category & Brand admin (unchanged)
# ═══════════════════════════════════════════════════════════
@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'parent', 'product_count', 'is_active']
    prepopulated_fields = {'slug': ('name',)}
    list_filter = ['parent', 'is_active']
    search_fields = ['name']

    def product_count(self, obj):
        return obj.products.count()
    product_count.short_description = 'Products'


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'is_active']
    prepopulated_fields = {'slug': ('name',)}
    list_filter = ['is_active']


# Import banner admin
from .admin_banners import BannerAdmin  # noqa


# ═══════════════════════════════════════════════════════════
# PRODUCT PLACEMENT ADMIN — Merchandising control
# ═══════════════════════════════════════════════════════════
from .models import ProductPlacement
from django.utils.html import format_html as _fh


@admin.register(ProductPlacement)
class ProductPlacementAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'product_link', 'page', 'section', 'row_col', 'position_col',
        'priority', 'is_active', 'created_at'
    ]
    list_filter = ['page', 'section', 'is_active', 'created_at']
    search_fields = ['product__name', 'product__slug']
    list_per_page = 50
    ordering = ['page', 'section', 'row', 'position', '-priority']
    readonly_fields = ['created_at', 'updated_at']

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == 'product':
            kwargs['queryset'] = Product.objects.filter(is_active=True).order_by('name')
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    fieldsets = (
        ('🎯 What to place', {
            'fields': ('product',),
            'description': '⚡ Choose the product you want to place on the site.'
        }),
        ('📍 Where to place', {
            'fields': ('page', 'section', 'row', 'position', 'priority'),
            'description': (
                '🗺️ <strong>Page</strong>: which page. '
                '<strong>Section</strong>: which section on that page. '
                '<strong>Row</strong>: which row (1, 2, 3...). '
                '<strong>Position</strong>: where in that row (1 = leftmost, 5 = rightmost on desktop). '
                '<strong>Priority</strong>: breaks ties (higher = first).'
            ),
        }),
        ('📅 Schedule', {
            'fields': ('is_active', 'start_date', 'end_date'),
            'description': '⏰ Leave dates empty for always-on. Set dates to schedule the placement.'
        }),
        ('📋 Meta', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    def product_link(self, obj):
        url = f'/admin/products/companyproduct/{obj.product.id}/change/'
        try:
            url = f'/admin/products/companyproduct/{obj.product.id}/change/'
        except Exception:
            pass
        return _fh('<strong>{}</strong><br><span style="color:#666;font-size:11px">Rs {}</span>',
                   obj.product.name, obj.product.price)
    product_link.short_description = 'Product'
    product_link.admin_order_field = 'product__name'

    def row_col(self, obj):
        return _fh('<span style="background:#e0e7ff;color:#3730a3;padding:2px 8px;border-radius:10px;font-weight:600">{}</span>', f'Row {obj.row}')
    row_col.short_description = 'Row'

    def position_col(self, obj):
        return _fh('<span style="background:#d1fae5;color:#065f46;padding:2px 8px;border-radius:10px;font-weight:600">{}</span>', f'#{obj.position}')
    position_col.short_description = 'Position'



# ═══════════════════════════════════════════════════════════
# NAVBAR ITEMS ADMIN — Full control over top bar
# ═══════════════════════════════════════════════════════════
from .models import NavbarItem
from django.utils.html import format_html as _fmt


@admin.register(NavbarItem)
class NavbarItemAdmin(admin.ModelAdmin):
    list_display = ['order_badge', 'preview', 'link_display', 'link_type', 'is_active', 'open_in_new_tab']
    list_editable = ['is_active']
    list_filter = ['link_type', 'is_active']
    search_fields = ['label', 'custom_url']
    ordering = ['display_order', 'label']
    list_per_page = 50

    fieldsets = (
        ('🎯 Position', {
            'fields': ('display_order',),
            'description': '🔢 <strong>Lower number = shown first.</strong> Example: 10 (first), 20 (second), 30 (third). Use gaps of 10-20 so you can insert new items later.'
        }),
        ('�� Appearance', {
            'fields': ('label', 'icon'),
            'description': '💬 <strong>Label</strong>: main text (e.g., "Trending"). <strong>Icon</strong>: optional emoji before label (e.g., 🔥, ⚡, 🆕).'
        }),
        ('🔗 Link Type', {
            'fields': ('link_type', 'category', 'page_url', 'custom_url', 'open_in_new_tab'),
            'description': (
                '⚠️ <strong>Choose ONE:</strong><br>'
                '• <strong>Category</strong> → pick from dropdown<br>'
                '• <strong>Site Page</strong> → pick from common pages<br>'
                '• <strong>Custom URL</strong> → type any URL'
            )
        }),
        ('👁️ Visibility', {
            'fields': ('is_active',),
            'description': 'Uncheck to hide without deleting.'
        }),
    )

    def order_badge(self, obj):
        return _fmt(
            '<span style="background:#e0e7ff;color:#3730a3;padding:4px 12px;'
            'border-radius:8px;font-weight:700;font-family:monospace;font-size:14px">{}</span>',
            obj.display_order
        )
    order_badge.short_description = 'Order'
    order_badge.admin_order_field = 'display_order'

    def preview(self, obj):
        icon = f"{obj.icon} " if obj.icon else ""
        return _fmt('<strong>{}{}</strong>', icon, obj.label)
    preview.short_description = 'Label'

    def link_display(self, obj):
        url = obj.get_url()
        return _fmt('<code style="background:#f3f4f6;padding:2px 6px;border-radius:4px;font-size:12px">{}</code>', url)
    link_display.short_description = 'Links to'


from .models import StoreSettings


@admin.register(StoreSettings)
class StoreSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        ('Brand and homepage', {'fields': ('store_name','announcement','hero_title','hero_description','hero_image','about_text')}),
        ('Fulfillment and payment', {'fields': ('shipping_cost','free_shipping_threshold','cod_enabled','jazzcash_number','easypaisa_number')}),
        ('Marketplace rules', {'fields': ('allow_seller_applications','require_seller_approval')}),
        ('Customer support and policies', {'fields': ('support_enabled','support_email','support_phone','shipping_policy','returns_policy')}),
    )
    def has_add_permission(self, request):
        return not StoreSettings.objects.exists() and super().has_add_permission(request)
    def has_delete_permission(self, request, obj=None):
        return False

