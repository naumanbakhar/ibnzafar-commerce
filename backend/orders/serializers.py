from rest_framework import serializers
from .models import Order, OrderItem, Payment, Transaction, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product', 'product_name', 'product_slug', 'price', 'quantity', 'subtotal', 'image_url']


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = ['id', 'transaction_type', 'amount', 'status', 'transaction_id', 'created_at']


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'method', 'status', 'amount', 'transaction_id', 'sender_number', 'receiver_number', 'created_at']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = PaymentSerializer(read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'order_number', 'full_name', 'phone', 'address', 'subtotal', 'shipping_cost',
                  'total', 'status', 'tracking_number', 'estimated_delivery', 'created_at', 'items', 'payment']


class SellerOrderSerializer(serializers.ModelSerializer):
    """Shows only THIS seller's items from the order."""
    my_items = serializers.SerializerMethodField()
    my_subtotal = serializers.SerializerMethodField()
    payment_method = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ['id', 'order_number', 'full_name', 'phone', 'address', 'status',
                  'created_at', 'my_items', 'my_subtotal', 'payment_method', 'payment_status']

    def _my_items(self, obj):
        return obj.items.filter(product__seller=self.context['request'].user)

    def get_my_items(self, obj):
        return OrderItemSerializer(self._my_items(obj), many=True).data

    def get_my_subtotal(self, obj):
        return sum(float(i.price) * i.quantity for i in self._my_items(obj))

    def get_payment_method(self, obj):
        try:
            return obj.payment.method
        except Payment.DoesNotExist:
            return None

    def get_payment_status(self, obj):
        try:
            return obj.payment.status
        except Payment.DoesNotExist:
            return None


class CheckoutItemSerializer(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=100)


class CreateOrderSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=200)
    phone = serializers.CharField(max_length=20)
    address = serializers.CharField(max_length=2000)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    postal_code = serializers.CharField(max_length=20, required=False, allow_blank=True)
    payment_method = serializers.ChoiceField(choices=['cod', 'jazzcash', 'easypaisa'])
    transaction_id = serializers.CharField(max_length=100, required=False, allow_blank=True)
    sender_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    notes = serializers.CharField(max_length=1000, required=False, allow_blank=True)
    items = CheckoutItemSerializer(many=True, allow_empty=False, max_length=100)
