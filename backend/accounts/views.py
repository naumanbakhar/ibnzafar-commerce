from rest_framework import generics, permissions, serializers
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from django.contrib.auth import authenticate, login, logout
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.cache import never_cache
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Sum, F, DecimalField, Value
from django.db.models.functions import Coalesce

from .serializers import (
    RegisterSerializer,
    UserSerializer,
    NewsletterSerializer,
    ContactMessageSerializer,
)


# ═══════════════════════════════════════════════════════════
# PUBLIC endpoints
# ═══════════════════════════════════════════════════════════
@api_view(['GET'])
@permission_classes([AllowAny])
def api_health(request):
    return Response({'status': 'ok', 'service': 'Ibn E Zafar Backend'})


class RegisterView(generics.CreateAPIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class NewsletterSubscribeView(APIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "public_write"
    permission_classes = [AllowAny]

    def post(self, request):
        s = NewsletterSerializer(data=request.data)
        if s.is_valid():
            s.save()
            return Response({'message': 'Subscribed!'}, status=201)
        return Response(s.errors, status=400)


class ContactMessageView(generics.CreateAPIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "public_write"
    queryset = []
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]


# ═══════════════════════════════════════════════════════════
# AUTH-REQUIRED endpoints
# ═══════════════════════════════════════════════════════════
@method_decorator(never_cache, name='dispatch')
class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def become_seller(request):
    from products.models import StoreSettings
    from .models import SellerApplication
    settings = StoreSettings.current()
    if request.user.is_seller:
        return Response({'message': 'Seller access is active.', 'is_seller': True})
    if not settings.allow_seller_applications:
        return Response({'detail': 'Seller applications are currently closed.'}, status=403)
    application, _ = SellerApplication.objects.get_or_create(user=request.user)
    if settings.require_seller_approval:
        return Response({'message': 'Application submitted for administrator review.', 'is_seller': False, 'status': application.status})
    request.user.is_seller = True
    request.user.save(update_fields=['is_seller'])
    application.status = 'approved'
    application.save(update_fields=['status'])
    return Response({'message': 'Seller access approved.', 'is_seller': True})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def buyer_stats(request):
    from orders.models import Order
    qs = Order.objects.filter(user=request.user)
    return Response({
        'total_orders': qs.count(),
        'pending_orders': qs.filter(status='pending').count(),
        'delivered_orders': qs.filter(status='delivered').count(),
        'cancelled_orders': qs.filter(status='cancelled').count(),
        'total_spent': float(qs.aggregate(t=Sum('total'))['t'] or 0),
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def seller_stats(request):
    if not request.user.is_seller:
        return Response({'detail': 'Not a seller'}, status=403)

    from products.models import Product
    from orders.models import OrderItem

    my_products = Product.objects.filter(seller=request.user)
    my_items = OrderItem.objects.filter(product__seller=request.user)

    revenue = my_items.aggregate(
        r=Coalesce(
            Sum(F('price') * F('quantity'), output_field=DecimalField()),
            Value(0),
            output_field=DecimalField(),
        )
    )['r'] or 0

    return Response({
        'total_products': my_products.count(),
        'active_products': my_products.filter(is_active=True).count(),
        'out_of_stock': my_products.filter(stock=0).count(),
        'total_orders': my_items.values('order_id').distinct().count(),
        'total_items_sold': my_items.aggregate(s=Sum('quantity'))['s'] or 0,
        'total_revenue': float(revenue),
    })


class LoginThrottleView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'


class RefreshThrottleView(TokenRefreshView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'


@method_decorator(never_cache, name='dispatch')
@method_decorator(ensure_csrf_cookie, name='dispatch')
class BrowserCSRFView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({'ready': True})


class BrowserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=4096)
    remember = serializers.BooleanField(default=False)


@method_decorator(csrf_protect, name='dispatch')
@method_decorator(never_cache, name='dispatch')
class BrowserLoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = BrowserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = authenticate(request=request._request, email=data['email'], password=data['password'])
        if user is None:
            return Response({'detail': 'Invalid email or password.'}, status=401)
        login(request._request, user)
        request.session.set_expiry(12 * 60 * 60 if data['remember'] else 0)
        return Response(UserSerializer(user).data)


@method_decorator(csrf_protect, name='dispatch')
@method_decorator(never_cache, name='dispatch')
class BrowserLogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request._request)
        return Response(status=204)
