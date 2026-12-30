from rest_framework import viewsets, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.db.models import Q, Sum, Avg
from django.utils import timezone

from .models import Category, Brand, Product, Banner, NavbarItem, ProductPlacement
from .serializers import (
    CategorySerializer,
    BrandSerializer,
    ProductSerializer,
    BannerSerializer,
    NavbarItemSerializer,
    ProductPlacementSerializer,
)


# ═══════════════════════════════════════════════════════════
# Permission helpers
# ═══════════════════════════════════════════════════════════
class IsSeller(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and getattr(request.user, 'is_seller', False)


# ═══════════════════════════════════════════════════════════
# ViewSets (public read-only)
# ═══════════════════════════════════════════════════════════
class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    lookup_field = 'slug'

    def get_queryset(self):
        qs = Category.objects.filter(parent__isnull=True, is_active=True)
        if self.request.query_params.get('navbar') == 'true':
            qs = qs.filter(show_in_navbar=True)
        return qs.prefetch_related('subcategories').order_by('display_order', 'name')


class BrandViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    queryset = Brand.objects.filter(is_active=True)
    serializer_class = BrandSerializer
    lookup_field = 'slug'


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = ProductSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['category', 'subcategory', 'brand']
    search_fields = ['name', 'description', 'category__name', 'brand__name']
    ordering_fields = ['price', 'created_at', 'sold_count', 'views_count', 'rating']
    lookup_field = 'slug'

    def get_queryset(self):
        qs = Product.objects.filter(is_active=True, category__is_active=True).select_related('category', 'brand', 'seller')
        params = self.request.query_params

        cat_slug = params.get('category_slug')
        if cat_slug:
            cat = Category.objects.filter(slug__iexact=cat_slug).first()
            qs = qs.filter(category=cat) if cat else qs.none()

        brand_slug = params.get('brand_slug')
        if brand_slug:
            qs = qs.filter(brand__slug=brand_slug)

        if params.get('featured') == 'true':
            qs = qs.filter(is_featured=True)

        return qs


class SellerProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsSeller]
    serializer_class = ProductSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Product.objects.filter(seller=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user, is_active=False, is_featured=False, is_new_arrival=True)

    def perform_update(self, serializer):
        if serializer.instance.seller != self.request.user:
            raise PermissionDenied('You can only edit your own products')
        serializer.save(is_active=False, is_featured=False)

    def perform_destroy(self, instance):
        if instance.seller != self.request.user:
            raise PermissionDenied('You can only delete your own products')
        instance.is_active = False
        instance.save()


class BannerViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    def get_queryset(self):
        now = timezone.now()
        return Banner.objects.filter(is_active=True).filter(Q(start_date__isnull=True)|Q(start_date__lte=now)).filter(Q(end_date__isnull=True)|Q(end_date__gte=now)).order_by('display_order','-created_at')
    serializer_class = BannerSerializer


class NavbarItemViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = NavbarItemSerializer

    def get_queryset(self):
        return NavbarItem.objects.filter(is_active=True).select_related('category').order_by(
            'display_order', 'label'
        )


class ProductPlacementViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = ProductPlacementSerializer

    def get_queryset(self):
        qs = ProductPlacement.objects.filter(is_active=True, product__is_active=True, product__category__is_active=True).select_related('product', 'product__category')
        page = self.request.query_params.get('page')
        section = self.request.query_params.get('section')
        if page:
            qs = qs.filter(page=page)
        if section:
            qs = qs.filter(section=section)
        return qs.order_by('row', 'position', '-priority', 'created_at')


# ═══════════════════════════════════════════════════════════
# Function-based endpoints (all public)
# ═══════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([AllowAny])
def top_selling(request):
    products = Product.objects.filter(is_active=True, category__is_active=True).order_by('-sold_count')[:8]
    return Response(ProductSerializer(products, many=True, context={'request': request}).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def top_trending(request):
    products = Product.objects.filter(is_active=True, category__is_active=True).order_by('-views_count')[:8]
    return Response(ProductSerializer(products, many=True, context={'request': request}).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def search_products(request):
    q = request.query_params.get('q', '').strip()
    if not q or len(q) < 2:
        return Response({'results': [], 'count': 0})
    products = Product.objects.filter(is_active=True, category__is_active=True).filter(
        Q(name__icontains=q) | Q(description__icontains=q) | Q(category__name__icontains=q)
    ).order_by('-sold_count')[:10]
    return Response({
        'results': ProductSerializer(products, many=True, context={'request': request}).data,
        'count': products.count(),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def store_stats(request):
    from orders.models import Order
    active = Product.objects.filter(is_active=True, category__is_active=True)
    total_sold = active.aggregate(total=Sum('sold_count'))['total'] or 0
    return Response({
        'products': Product.objects.filter(is_active=True, category__is_active=True).count(),
        'categories': Category.objects.filter(is_active=True).count(),
        'brands': Brand.objects.count(),
        'customers': Order.objects.values('user').distinct().count(),
        'rating': float(active.filter(review_count__gt=0).aggregate(value=Avg('rating'))['value'] or 0),
        'sold': total_sold,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def category_products(request, slug):
    category = Category.objects.filter(slug=slug, is_active=True).first()
    if not category:
        return Response({'detail': 'Category not found'}, status=404)
    products = Product.objects.filter(category=category, is_active=True).order_by('-sold_count')
    return Response({
        'category': CategorySerializer(category).data,
        'products': ProductSerializer(products, many=True, context={'request': request}).data,
        'count': products.count(),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def debug_categories(request):
    data = [{
        'id': cat.id,
        'name': cat.name,
        'slug': cat.slug,
        'active': cat.is_active,
        'total_products': cat.products.count(),
        'active_products': cat.products.filter(is_active=True).count(),
    } for cat in Category.objects.filter(parent__isnull=True).order_by('name')]
    return Response({
        'categories': data,
        'total_products': Product.objects.count(),
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def active_banners(request):
    now = timezone.now()
    placement = request.query_params.get('placement', 'homepage')
    qs = Banner.objects.filter(is_active=True, placement=placement).filter(
        Q(start_date__isnull=True) | Q(start_date__lte=now)
    ).filter(
        Q(end_date__isnull=True) | Q(end_date__gte=now)
    ).order_by('display_order', '-created_at')
    serializer = BannerSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def marketplace_stats(request):
    admin_products = Product.objects.filter(is_active=True, seller__isnull=True).count()
    seller_products = Product.objects.filter(is_active=True, seller__isnull=False).count()
    total_sellers = Product.objects.filter(seller__isnull=False).values('seller').distinct().count()
    return Response({
        'admin_products': admin_products,
        'seller_products': seller_products,
        'total_sellers': total_sellers,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def products_by_placement(request):
    page = request.query_params.get('page', 'homepage')
    section = request.query_params.get('section', 'products_row_1')
    try:
        limit = max(1, min(100, int(request.query_params.get('limit', 20))))
    except ValueError:
        return Response({'detail':'Invalid limit'}, status=400)
    fallback = request.query_params.get('fallback', 'true').lower() == 'true'

    now = timezone.now()
    placements = ProductPlacement.objects.filter(
        page=page,
        section=section,
        is_active=True,
        product__is_active=True,
        product__category__is_active=True,
    ).filter(
        Q(start_date__isnull=True) | Q(start_date__lte=now)
    ).filter(
        Q(end_date__isnull=True) | Q(end_date__gte=now)
    ).select_related('product', 'product__category', 'product__brand').order_by(
        'row', 'position', '-priority', 'created_at'
    )[:limit]

    products = [p.product for p in placements]
    source = 'placement'

    if not products and fallback:
        products = list(
            Product.objects.filter(is_active=True, category__is_active=True)
            .select_related('category', 'brand')
            .order_by('-created_at')[:limit]
        )
        source = 'fallback'

    return Response({
        'page': page,
        'section': section,
        'count': len(products),
        'source': source,
        'products': ProductSerializer(products, many=True, context={'request': request}).data,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def store_settings(request):
    from .models import StoreSettings
    s = StoreSettings.current()
    return Response({
        'store_name': s.store_name, 'announcement': s.announcement, 'hero_title': s.hero_title,
        'hero_description': s.hero_description, 'hero_image': s.hero_image.url if s.hero_image else '',
        'support_email': s.support_email, 'support_phone': s.support_phone,
        'shipping_cost': s.shipping_cost, 'free_shipping_threshold': s.free_shipping_threshold,
        'cod_enabled': s.cod_enabled, 'jazzcash_number': s.jazzcash_number,
        'easypaisa_number': s.easypaisa_number, 'allow_seller_applications': s.allow_seller_applications,
        'require_seller_approval': s.require_seller_approval, 'support_enabled': s.support_enabled,
        'shipping_policy': s.shipping_policy, 'returns_policy': s.returns_policy, 'about_text': s.about_text,
    })
