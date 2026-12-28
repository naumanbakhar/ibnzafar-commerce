from django.urls import path
from .views import store_settings
from rest_framework.routers import DefaultRouter
from .views import (
    CategoryViewSet, BrandViewSet, ProductViewSet, SellerProductViewSet, NavbarItemViewSet, BannerViewSet, ProductPlacementViewSet,
    top_selling, top_trending, search_products,
    store_stats, category_products, debug_categories, marketplace_stats, active_banners, products_by_placement,
)

router = DefaultRouter()
router.register('categories', CategoryViewSet, basename='category')
router.register('brands', BrandViewSet, basename='brand')
router.register('products', ProductViewSet, basename='product')
router.register('seller-products', SellerProductViewSet, basename='seller-product')
router.register('banners', BannerViewSet, basename='banner')
router.register('navbar-items', NavbarItemViewSet, basename='navbar-item')
router.register('placements', ProductPlacementViewSet, basename='placement')

urlpatterns = router.urls + [
    path('top-selling/', top_selling),
    path('top-trending/', top_trending),
    path('search/', search_products),
    path('stats/', store_stats),
    path('category/<slug:slug>/', category_products),
    path('store-settings/', store_settings),
    path('marketplace-stats/', marketplace_stats),
    path('banners-active/', active_banners),
    path('products-by-placement/', products_by_placement),
]
