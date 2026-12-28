from rest_framework.routers import DefaultRouter
from .views import OrderViewSet, SellerOrderList
from django.urls import path

router = DefaultRouter()
router.register('orders', OrderViewSet, basename='orders')

urlpatterns = router.urls + [path("seller-orders/", SellerOrderList.as_view())]
