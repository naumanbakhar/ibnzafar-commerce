from django.db import models, transaction
import uuid
from django.conf import settings
from django.utils import timezone
from products.models import Product


class Order(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('awaiting_payment', 'Awaiting Payment'),
        ('confirmed', 'Confirmed'),
        ('processing', 'Processing'),
        ('shipped', 'Shipped'),
        ('out_for_delivery', 'Out for Delivery'),
        ('delivered', 'Delivered'),
        ('cancelled', 'Cancelled'),
        ('returned', 'Returned'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='orders')
    order_number = models.CharField(max_length=20, unique=True, blank=True)

    full_name = models.CharField(max_length=200)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True)
    address = models.TextField()
    city = models.CharField(max_length=100, blank=True)
    postal_code = models.CharField(max_length=20, blank=True)

    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True)

    tracking_number = models.CharField(max_length=100, blank=True)
    estimated_delivery = models.DateField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['status']),
            models.Index(fields=['user', '-created_at']),
        ]

    def save(self, *args, **kwargs):
        if not self.order_number:
            self.order_number = f"IZ{timezone.now().strftime('%y%m%d')}{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)

    @property
    def is_payment_verified(self):
        try:
            return self.payment.status in ['verified', 'completed']
        except Payment.DoesNotExist:
            return False

    def __str__(self):
        return f"{self.order_number} — {self.full_name}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    product_name = models.CharField(max_length=200)
    product_slug = models.CharField(max_length=200, blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    image_url = models.CharField(max_length=500, blank=True)

    def save(self, *args, **kwargs):
        self.subtotal = self.price * self.quantity
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.quantity} × {self.product_name}"


class Payment(models.Model):
    METHOD_CHOICES = [
        ('cod', 'Cash on Delivery'),
        ('jazzcash', 'JazzCash'),
        ('easypaisa', 'EasyPaisa'),
        ('bank_transfer', 'Bank Transfer'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('awaiting_verification', 'Awaiting Verification'),
        ('verified', 'Verified'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('rejected', 'Rejected'),
        ('refunded', 'Refunded'),
        ('cancelled', 'Cancelled'),
    ]

    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='payment')
    method = models.CharField(max_length=20, choices=METHOD_CHOICES, default='cod')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='pending')
    amount = models.DecimalField(max_digits=10, decimal_places=2)

    sender_number = models.CharField(max_length=20, blank=True)
    receiver_number = models.CharField(max_length=20, blank=True, default='')
    transaction_id = models.CharField(max_length=100, blank=True, db_index=True)

    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='verified_payments'
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    verification_notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['transaction_id']),
            models.Index(fields=['status']),
            models.Index(fields=['method']),
        ]

        constraints = [models.UniqueConstraint(fields=['method','transaction_id'], condition=~models.Q(transaction_id=''), name='unique_nonempty_payment_reference')]

    @transaction.atomic
    def verify(self, user=None, notes=''):
        """Mark payment as verified — automatically updates order + adds history."""
        self.refresh_from_db()
        if self.status not in ['pending', 'awaiting_verification'] or self.order.status in ['cancelled', 'returned']:
            return self
        self.status = 'verified'
        self.verified_by = user
        self.verified_at = timezone.now()
        self.verification_notes = notes
        self.save()

        # Update order status
        order = self.order
        if order.status in ['pending', 'awaiting_payment']:
            order.status = 'confirmed'
            order.save()

        # Create transaction record
        Transaction.objects.create(
            payment=self,
            transaction_type='payment',
            amount=self.amount,
            status='verified',
            transaction_id=self.transaction_id,
            message=f'Payment verified by {user.username if user else "system"}. {notes}',
        )

        # Add to order status history
        OrderStatusHistory.objects.create(
            order=order,
            status='confirmed',
            note=f'Payment verified ({self.get_method_display()})',
            changed_by=user,
        )

        return self

    @transaction.atomic
    def reject(self, user=None, reason=''):
        """Mark payment as rejected."""
        self.refresh_from_db()
        if self.status not in ['pending', 'awaiting_verification'] or self.order.status in ['cancelled', 'returned']:
            return self
        self.status = 'rejected'
        self.verified_by = user
        self.verified_at = timezone.now()
        self.verification_notes = reason
        self.save()

        order = self.order
        order.status = 'awaiting_payment'
        order.save()

        Transaction.objects.create(
            payment=self,
            transaction_type='payment',
            amount=self.amount,
            status='rejected',
            transaction_id=self.transaction_id,
            message=f'Payment rejected by {user.username if user else "system"}: {reason}',
        )

        OrderStatusHistory.objects.create(
            order=order,
            status='awaiting_payment',
            note=f'Payment rejected: {reason}',
            changed_by=user,
        )

        return self

    def __str__(self):
        return f"Payment for {self.order.order_number} — {self.get_method_display()}"


class Transaction(models.Model):
    TYPE_CHOICES = [
        ('payment', 'Payment'),
        ('refund', 'Refund'),
        ('partial_refund', 'Partial Refund'),
        ('adjustment', 'Adjustment'),
    ]

    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='transactions')
    transaction_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='payment')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=30, choices=Payment.STATUS_CHOICES, default='pending')

    gateway_reference = models.CharField(max_length=100, blank=True)
    transaction_id = models.CharField(max_length=100, blank=True)
    message = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transaction_type} — Rs {self.amount} — {self.status}"


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='status_history')
    status = models.CharField(max_length=30)
    note = models.TextField(blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Order status history'

    def __str__(self):
        return f"{self.order.order_number} → {self.status}"
