from django.contrib import admin
from django.utils.html import format_html
from .models import Banner, Product


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ['preview', 'title_display', 'placement', 'is_active', 'display_order', 'created_at']
    list_editable = ['is_active', 'display_order']
    list_filter = ['placement', 'is_active', 'created_at']
    search_fields = ['title', 'highlight', 'badge_text']
    ordering = ['placement', 'display_order', '-created_at']
    list_per_page = 30

    fieldsets = (
        ('📍 Where to show this', {
            'fields': ('placement',),
            'description': '⚠️ <strong>Choose where the poster appears.</strong> Add multiple banners to the same slot → they will auto-rotate every 3 seconds.'
        }),
        ('🖼️ Image or Colors', {
            'fields': ('image', 'gradient_from', 'gradient_via', 'gradient_to', 'accent_color', 'badge_color', 'emoji'),
            'description': '📸 <strong>Upload an image OR set gradient colors.</strong> If image is uploaded → it overrides the gradient. Recommended size: 800×600px (4:3) or 1200×600px.'
        }),
        ('📝 Text Content', {
            'fields': ('badge_text', 'title', 'highlight', 'subtitle'),
            'description': '💬 <strong>Badge</strong> = small label at top. <strong>Title</strong> = main heading. <strong>Highlight</strong> = colored word. <strong>Subtitle</strong> = description.'
        }),
        ('🔘 Call-to-Action Button', {
            'fields': ('cta_text', 'cta_link'),
            'description': '🖱️ Button text (e.g., "Shop Now") and where it goes (e.g., "/category/electronics").'
        }),
        ('💰 Featured Product (Optional)', {
            'fields': ('featured_product', 'sale_label', 'sale_label_color', 'show_stock_urgency'),
            'description': '⚡ Show a product with price/discount on this poster. Only used for the BIG hero slider, not the 3 small slots.',
            'classes': ('collapse',),
        }),
        ('⚙️ Display & Schedule', {
            'fields': ('display_order', 'is_active', 'start_date', 'end_date'),
            'description': '🔢 Lower order = shown first. Deactivate to hide. Set start/end dates for scheduled posters.'
        }),
    )

    def preview(self, obj):
        if obj.image:
            return format_html(
                '<img src="{}" style="width:120px;height:60px;object-fit:cover;border-radius:6px;border:1px solid #ddd"/>',
                obj.image.url
            )
        bg = f'linear-gradient(135deg, {obj.gradient_from or "#051220"}, {obj.gradient_to or "#102a43"})'
        return format_html(
            '<div style="width:120px;height:60px;border-radius:6px;background:{};'
            'display:flex;align-items:center;justify-content:center;font-size:24px">{}</div>',
            bg, obj.emoji or '🛍️'
        )
    preview.short_description = 'Preview'

    def title_display(self, obj):
        return format_html(
            '<strong>{}</strong><br><span style="color:{};font-size:12px">{}</span>',
            obj.title, obj.accent_color or '#059669', obj.highlight
        )
    title_display.short_description = 'Title'

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == 'featured_product':
            kwargs['queryset'] = Product.objects.filter(is_active=True).order_by('name')
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

    def save_model(self, request, obj, form, change):
        # Auto-set defaults if empty
        if not obj.title:
            obj.title = 'Featured'
        if not obj.highlight:
            obj.highlight = 'Sale'
        super().save_model(request, obj, form, change)
