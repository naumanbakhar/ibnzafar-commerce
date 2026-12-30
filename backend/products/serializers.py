from rest_framework import serializers
from .models import Category, Brand, Product, Banner, ProductPlacement, NavbarItem


class SubcategoryMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug']


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    subcategories = SubcategoryMiniSerializer(many=True, read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'image', 'image_url', 'description',
                  'parent', 'product_count', 'is_active', 'display_order',
                  'show_in_navbar', 'subcategories', 'meta_title', 'meta_description', 'meta_keywords']

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url

class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'logo', 'is_active']


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    brand_name = serializers.CharField(source='brand.name', read_only=True, allow_null=True)
    final_price = serializers.SerializerMethodField()
    discount_percent = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'category', 'category_name', 'category_slug', 'subcategory', 'brand', 'brand_name',
            'seller', 'name', 'slug', 'sku', 'description', 'short_description',
            'price', 'discount_price', 'final_price', 'discount_percent',
            'stock', 'image', 'image_url', 'image2', 'image3',
            'is_active', 'is_featured', 'is_new_arrival',
            'rating', 'review_count', 'sold_count', 'views_count', 'created_at', 'meta_title', 'meta_description']
        read_only_fields = [
            'seller', 'slug', 'sku', 'is_active', 'is_featured', 'final_price', 'discount_percent',
            'image_url', 'category_name', 'category_slug', 'brand_name',
            'rating', 'review_count', 'sold_count', 'views_count',
        ]

    def validate_image(self, value):
        return self._validate_upload(value)

    def validate_image2(self, value):
        return self._validate_upload(value)

    def validate_image3(self, value):
        return self._validate_upload(value)

    @staticmethod
    def _validate_upload(value):
        if value is not None:
            if value.size > 5 * 1024 * 1024:
                raise serializers.ValidationError("Images must be 5 MB or smaller.")
            image = getattr(value, 'image', None)
            if image and (image.width * image.height > 25000000 or image.format not in ('JPEG', 'PNG', 'WEBP')):
                raise serializers.ValidationError("Use JPEG, PNG or WebP up to 25 megapixels.")
        return value

    def validate(self, attrs):
        price = attrs.get("price", getattr(self.instance, "price", None))
        discount = attrs.get("discount_price", getattr(self.instance, "discount_price", None))
        if discount is not None and (discount < 0 or (price is not None and discount >= price)):
            raise serializers.ValidationError({"discount_price": "Discount price must be nonnegative and less than the regular price."})
        return attrs

    def get_final_price(self, obj):
        return float(obj.final_price)

    def get_discount_percent(self, obj):
        return obj.discount_percent

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url



class BannerSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    features_list = serializers.SerializerMethodField()
    featured_product_detail = serializers.SerializerMethodField()

    class Meta:
        model = Banner
        fields = [
            'id', 'title', 'highlight', 'badge_text', 'subtitle',
            'cta_text', 'cta_link', 'cta2_text', 'cta2_link',
            'image', 'image_url',
            'gradient_from', 'gradient_via', 'gradient_to',
            'accent_color', 'badge_color', 'emoji',
            'features', 'features_list',
            'featured_product', 'featured_product_detail',
            'sale_label', 'sale_label_color', 'show_stock_urgency',
            'show_features_fallback',
            'placement',
            'display_order',
        ]

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url

    def get_features_list(self, obj):
        if not obj.features:
            return []
        return [f.strip() for f in obj.features.split(',') if f.strip()]

    def get_featured_product_detail(self, obj):
        if not obj.featured_product or not obj.featured_product.is_active or not obj.featured_product.category.is_active:
            return None
        p = obj.featured_product
        image_url = None
        if p.image:
            request = self.context.get('request')
            image_url = request.build_absolute_uri(p.image.url) if request else p.image.url

        discount_pct = 0
        if p.discount_price and p.price > 0:
            discount_pct = round((1 - float(p.discount_price) / float(p.price)) * 100)

        savings = 0
        if p.discount_price:
            savings = float(p.price) - float(p.discount_price)

        return {
            'id': p.id,
            'name': p.name,
            'slug': p.slug,
            'image_url': image_url,
            'price': float(p.price),
            'discount_price': float(p.discount_price) if p.discount_price is not None else None,
            'final_price': float(p.final_price),
            'discount_percent': discount_pct,
            'savings': savings,
            'stock': p.stock,
            'rating': float(p.rating),
            'sold_count': p.sold_count,
        }



class ProductPlacementSerializer(serializers.ModelSerializer):
    product_detail = ProductSerializer(source='product', read_only=True)

    class Meta:
        model = ProductPlacement
        fields = [
            'id', 'product', 'product_detail',
            'page', 'section', 'row', 'position', 'priority',
            'is_active', 'start_date', 'end_date', 'created_at',
        ]



class NavbarItemSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    category_slug = serializers.CharField(source='category.slug', read_only=True, allow_null=True)

    class Meta:
        model = NavbarItem
        fields = [
            'id', 'label', 'icon', 'link_type',
            'category', 'category_slug',
            'custom_url', 'page_url', 'url',
            'display_order', 'is_active', 'open_in_new_tab',
        ]

    def get_url(self, obj):
        return obj.get_url()
