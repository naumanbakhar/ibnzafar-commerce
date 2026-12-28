from collections import Counter
from decimal import Decimal
from django.db import transaction, IntegrityError
from django.db.models import F
from rest_framework import viewsets, permissions, status, mixins, generics
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, PermissionDenied
from .models import Order, OrderItem, Payment, Transaction, OrderStatusHistory
from .serializers import OrderSerializer, CreateOrderSerializer, SellerOrderSerializer
from products.models import Product, StoreSettings

class OrderViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).select_related('payment').prefetch_related('items')

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        settings = StoreSettings.current()
        method = data['payment_method']
        receiver = {'jazzcash': settings.jazzcash_number, 'easypaisa': settings.easypaisa_number}.get(method, '')
        if (method == 'cod' and not settings.cod_enabled) or (method != 'cod' and not receiver):
            raise ValidationError({'detail': 'This payment method is not enabled.'})
        if method != 'cod' and not data.get('transaction_id', '').strip():
            raise ValidationError({'detail': 'Enter your payment reference for manual verification.'})
        reference = data.get('transaction_id', '').strip() if method != 'cod' else ''
        if reference and Payment.objects.filter(method=method, transaction_id=reference).exists():
            raise ValidationError({'detail': 'This payment reference was already submitted.'})
        quantities = Counter()
        for item in data['items']:
            quantities[item['product']] += item['quantity']
        products = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=quantities, is_active=True, category__is_active=True).order_by('pk')}
        subtotal = Decimal('0')
        if len(products) != len(quantities):
            raise ValidationError({'detail': 'One or more products are no longer available.'})
        for pk, qty in quantities.items():
            p = products[pk]
            if qty > 100 or p.stock < qty:
                raise ValidationError({'detail': f'Insufficient stock for {p.name}.'})
            subtotal += p.final_price * qty
        shipping = Decimal('0') if subtotal >= settings.free_shipping_threshold else settings.shipping_cost
        total = subtotal + shipping
        if total > Decimal('99999999.99'):
            raise ValidationError({'detail': 'Order exceeds maximum value.'})
        order = Order.objects.create(user=request.user, full_name=data['full_name'], phone=data['phone'],
            address=data['address'], email=request.user.email, city=data.get('city',''), postal_code=data.get('postal_code',''),
            subtotal=subtotal, shipping_cost=shipping, total=total, status='pending' if method == 'cod' else 'awaiting_payment',
            notes=data.get('notes',''))
        for pk, qty in quantities.items():
            p = products[pk]
            updated = Product.objects.filter(pk=pk, stock__gte=qty, is_active=True).update(stock=F('stock')-qty, sold_count=F('sold_count')+qty)
            if not updated:
                raise ValidationError({'detail': f'Insufficient stock for {p.name}.'})
            OrderItem.objects.create(order=order, product=p, product_name=p.name, product_slug=p.slug,
                price=p.final_price, quantity=qty, image_url=p.image.url if p.image else '')
        try:
            with transaction.atomic():
                payment = Payment.objects.create(order=order, method=method, status='pending' if method == 'cod' else 'awaiting_verification',
                    amount=total, transaction_id=reference, sender_number=data.get('sender_number','') if method != 'cod' else '', receiver_number=receiver)
        except IntegrityError:
            raise ValidationError({'detail':'Payment reference already exists.'})
        Transaction.objects.create(payment=payment, amount=total, status=payment.status, transaction_id=reference,
                                   message='Order submitted; payment is not confirmed.')
        OrderStatusHistory.objects.create(order=order, status=order.status, note='Order submitted', changed_by=request.user)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

class SellerOrderList(generics.ListAPIView):
    serializer_class = SellerOrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self):
        if not self.request.user.is_seller:
            raise PermissionDenied('Seller access is required.')
        return Order.objects.filter(items__product__seller=self.request.user).distinct().order_by('-created_at')
