from django.contrib import admin, messages
from django.utils.html import format_html, mark_safe
from django.utils import timezone
from django.urls import reverse, path
from django.shortcuts import redirect
from django.db import transaction
from django.db.models import F
from products.models import Product
from .models import Order, OrderItem, Payment, Transaction, OrderStatusHistory


STATUS_COLORS = {
    'pending': '#f59e0b',
    'awaiting_payment': '#8b5cf6',
    'awaiting_verification': '#3b82f6',
    'verified': '#10b981',
    'completed': '#059669',
    'confirmed': '#10b981',
    'processing': '#0ea5e9',
    'shipped': '#6366f1',
    'out_for_delivery': '#a855f7',
    'delivered': '#10b981',
    'failed': '#ef4444',
    'rejected': '#dc2626',
    'refunded': '#6b7280',
    'cancelled': '#6b7280',
    'returned': '#6b7280',
}


def colored_badge(text, color):
    return format_html(
        '<span style="background:{};color:white;padding:3px 10px;'
        'border-radius:12px;font-size:11px;font-weight:600;white-space:nowrap">{}</span>',
        color, text
    )


# ==================== BULK ACTIONS ====================
@admin.action(description='Verify selected payments (only after receipt confirmed)', permissions=['change'])
def verify_payments(modeladmin, request, queryset):
    success = 0
    for payment in queryset:
        if payment.status in ['pending', 'awaiting_verification']:
            try:
                payment.verify(user=request.user, notes='Verified via admin bulk action')
                success += 1
            except Exception as e:
                messages.error(request, f'Error: {e}')
    if success:
        messages.success(request, f'✅ {success} payment(s) verified.')
    else:
        messages.warning(request, 'No payments were verified.')


@admin.action(description='Reject selected payments', permissions=['change'])
def reject_payments(modeladmin, request, queryset):
    success = 0
    for payment in queryset:
        if payment.status in ['pending', 'awaiting_verification']:
            payment.reject(user=request.user, reason='Rejected via admin')
            success += 1
    if success:
        messages.warning(request, f'❌ {success} payment(s) rejected.')


@admin.action(description='💰 Mark as completed')
def mark_completed(modeladmin, request, queryset):
    count = queryset.update(status='completed', updated_at=timezone.now())
    messages.success(request, f'💰 {count} payment(s) marked as completed.')


# ==================== PAYMENT ADMIN ====================
class TransactionInline(admin.TabularInline):
    def has_add_permission(self, request, obj=None): return False
    model = Transaction
    extra = 0
    readonly_fields = ['created_at', 'transaction_type', 'amount', 'status',
                       'transaction_id', 'gateway_reference', 'message']
    can_delete = False


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['id', 'order_link', 'method_badge', 'status_badge', 'amount',
                    'transaction_id', 'sender_number', 'created_at']
    list_filter = ['method', 'status', 'created_at']
    search_fields = ['transaction_id', 'order__order_number', 'order__phone',
                     'sender_number', 'order__full_name']
    readonly_fields = ['created_at', 'updated_at', 'order_info', 'order', 'method', 'status', 'amount', 'sender_number', 'receiver_number', 'transaction_id', 'verified_by', 'verified_at', 'verification_notes']
    list_per_page = 30
    actions = [verify_payments, reject_payments]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
    inlines = [TransactionInline]

    fieldsets = (
        ('📋 Order Information', {'fields': ('order', 'order_info')}),
        ('💳 Payment Details', {'fields': ('method', 'status', 'amount', 'sender_number',
                                            'receiver_number', 'transaction_id')}),
        ('✅ Verification', {'fields': ('verified_by', 'verified_at', 'verification_notes')}),
        ('📅 Timestamps', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )

    def order_link(self, obj):
        url = reverse('admin:orders_order_change', args=[obj.order.id])
        return format_html('<a href="{}" style="font-weight:600">{}</a>', url, obj.order.order_number)
    order_link.short_description = 'Order'

    def method_badge(self, obj):
        icons = {'cod': '💵', 'jazzcash': '📱', 'easypaisa': '📱', 'bank_transfer': '🏦'}
        return f"{icons.get(obj.method, '')} {obj.get_method_display()}"
    method_badge.short_description = 'Method'

    def status_badge(self, obj):
        return colored_badge(obj.get_status_display(), STATUS_COLORS.get(obj.status, '#6b7280'))
    status_badge.short_description = 'Status'

    def verify_buttons(self, obj):
        if obj.status in ['pending', 'awaiting_verification']:
            verify_url = f'/admin/orders/payment/{obj.id}/verify/'
            reject_url = f'/admin/orders/payment/{obj.id}/reject/'
            return format_html(
                '<a href="{}" style="background:#10b981;color:white;padding:4px 10px;'
                'border-radius:6px;font-size:11px;text-decoration:none;margin-right:4px">✓ Verify</a>'
                '<a href="{}" style="background:#ef4444;color:white;padding:4px 10px;'
                'border-radius:6px;font-size:11px;text-decoration:none">✗ Reject</a>',
                verify_url, reject_url
            )
        return mark_safe('—')
    verify_buttons.short_description = 'Actions'

    def order_info(self, obj):
        o = obj.order
        return format_html(
            '<div style="background:#f3f4f6;padding:12px;border-radius:8px;line-height:1.8">'
            '<strong>Order:</strong> {}<br>'
            '<strong>Customer:</strong> {}<br>'
            '<strong>Phone:</strong> {}<br>'
            '<strong>Address:</strong> {}<br>'
            '<strong>Total:</strong> Rs {}'
            '</div>',
            o.order_number, o.full_name, o.phone, o.address, o.total
        )
    order_info.short_description = 'Order Details'

    def verify_actions_display(self, obj):
        if obj.status in ['pending', 'awaiting_verification']:
            return format_html(
                '<a href="{}" style="background:#10b981;color:white;'
                'padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;'
                'margin-right:10px;display:inline-block">✅ Verify Payment</a>'
                '<a href="{}" style="background:#ef4444;color:white;'
                'padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;'
                'display:inline-block">❌ Reject Payment</a>',
                f'/admin/orders/payment/{obj.id}/verify/',
                f'/admin/orders/payment/{obj.id}/reject/'
            )
        if obj.status in ['verified', 'completed']:
            return format_html(
                '<div style="background:#d1fae5;color:#065f46;padding:12px;'
                'border-radius:8px;font-weight:600">✅ Payment verified on {} by {}</div>',
                obj.verified_at.strftime('%d %b %Y, %I:%M %p') if obj.verified_at else '—',
                obj.verified_by.username if obj.verified_by else '—'
            )
        if obj.status == 'rejected':
            return mark_safe(
                '<div style="background:#fee2e2;color:#991b1b;padding:12px;'
                'border-radius:8px;font-weight:600">❌ Payment rejected</div>'
            )
        return mark_safe('—')
    verify_actions_display.short_description = 'Quick Actions'


# ==================== ORDER ADMIN ====================
class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['product', 'product_name', 'product_slug', 'price', 'quantity', 'subtotal', 'image_url']
    can_delete = False
    def has_add_permission(self, request, obj=None): return False


class OrderStatusHistoryInline(admin.TabularInline):
    def has_add_permission(self, request, obj=None): return False
    model = OrderStatusHistory
    extra = 0
    readonly_fields = ['status', 'note', 'changed_by', 'created_at']
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'full_name', 'phone', 'total_display',
                    'status_badge', 'payment_badge', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['order_number', 'full_name', 'phone', 'tracking_number']
    readonly_fields = ['order_number', 'created_at', 'updated_at', 'user', 'subtotal', 'shipping_cost', 'discount_amount', 'tax_amount', 'total']

    def has_add_permission(self, request): return False
    def has_delete_permission(self, request, obj=None): return False

    @transaction.atomic
    def save_model(self, request, obj, form, change):
        old = Order.objects.select_for_update().get(pk=obj.pk)
        if old.status == 'cancelled' and obj.status != 'cancelled':
            obj.status = 'cancelled'
            messages.warning(request, 'Cancelled orders cannot be reopened; create a new order.')
        if obj.status == 'cancelled' and old.status != 'cancelled':
            for item in obj.items.exclude(product=None):
                Product.objects.filter(pk=item.product_id).update(stock=F('stock')+item.quantity, sold_count=F('sold_count')-item.quantity)
        if obj.status != old.status:
            OrderStatusHistory.objects.create(order=obj, status=obj.status, changed_by=request.user, note='Updated in admin')
        if obj.status == 'delivered' and not obj.delivered_at:
            obj.delivered_at = timezone.now()
        super().save_model(request, obj, form, change)
    inlines = [OrderItemInline, OrderStatusHistoryInline]
    list_per_page = 30

    fieldsets = (
        ('👤 Customer', {'fields': ('user', 'full_name', 'phone', 'email')}),
        ('🚚 Delivery', {'fields': ('address', 'city', 'postal_code')}),
        ('📦 Order Details', {'fields': ('order_number', 'subtotal', 'shipping_cost',
                                          'discount_amount', 'tax_amount', 'total')}),
        ('📊 Status', {'fields': ('status', 'tracking_number', 'estimated_delivery',
                                   'delivered_at', 'notes')}),
        ('📅 Timestamps', {'fields': ('created_at', 'updated_at'), 'classes': ('collapse',)}),
    )

    def total_display(self, obj):
        return format_html('<strong>Rs {}</strong>', obj.total)
    total_display.short_description = 'Total'
    total_display.admin_order_field = 'total'

    def status_badge(self, obj):
        return colored_badge(obj.get_status_display(), STATUS_COLORS.get(obj.status, '#6b7280'))
    status_badge.short_description = 'Status'

    def payment_badge(self, obj):
        try:
            p = obj.payment
            return colored_badge(
                f"{p.get_method_display()} — {p.get_status_display()}",
                STATUS_COLORS.get(p.status, '#6b7280')
            )
        except Payment.DoesNotExist:
            return mark_safe('—')
    payment_badge.short_description = 'Payment'


# ==================== TRANSACTION ADMIN ====================
@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False
    def has_delete_permission(self, request, obj=None): return False
    list_display = ['id', 'payment_link', 'transaction_type', 'amount', 'status',
                    'transaction_id', 'created_at']
    list_filter = ['transaction_type', 'status', 'created_at']
    search_fields = ['transaction_id', 'gateway_reference', 'payment__order__order_number']
    readonly_fields = ['created_at']

    def payment_link(self, obj):
        url = reverse('admin:orders_payment_change', args=[obj.payment.id])
        return format_html('<a href="{}">{}</a>', url, obj.payment.order.order_number)
    payment_link.short_description = 'Order'


# ==================== ORDER HISTORY ADMIN ====================
@admin.register(OrderStatusHistory)
class OrderStatusHistoryAdmin(admin.ModelAdmin):
    def has_add_permission(self, request): return False
    def has_change_permission(self, request, obj=None): return False
    def has_delete_permission(self, request, obj=None): return False
    list_display = ['order_link', 'status_badge', 'changed_by', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['order__order_number']
    readonly_fields = ['created_at']

    def order_link(self, obj):
        url = reverse('admin:orders_order_change', args=[obj.order.id])
        return format_html('<a href="{}">{}</a>', url, obj.order.order_number)
    order_link.short_description = 'Order'

    def status_badge(self, obj):
        return colored_badge(obj.status, STATUS_COLORS.get(obj.status, '#6b7280'))
    status_badge.short_description = 'Status'



admin.site.site_header = 'Ibn E Zafar | Commerce operations'
admin.site.site_title = 'Ibn E Zafar Admin'
admin.site.index_title = 'Store overview'
