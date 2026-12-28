from django.contrib import admin
from django.contrib.auth import get_user_model
from django.db.models import Sum, F
from django.urls import reverse
from products.models import Product, StoreSettings
from orders.models import Order, Payment
from accounts.models import SellerApplication, ContactMessage
from chatbot.models import Conversation,SupportTicket,AssistantSettings

original_index = admin.site.index

def store_index(request, extra_context=None):
    context = dict(extra_context or {})
    cards = []
    def metric(permission, label, value, url):
        if request.user.has_perm(permission):
            cards.append({'label': label, 'value': value(), 'url': reverse(url)})
    metric('orders.view_order','Orders',lambda: Order.objects.count(),'admin:orders_order_changelist')
    metric('orders.view_payment','Confirmed receipts',lambda: 'Rs {:,.0f}'.format(Payment.objects.filter(status__in=['verified','completed']).aggregate(total=Sum('amount'))['total'] or 0),'admin:orders_payment_changelist')
    metric('products.view_companyproduct','Active listings',lambda: Product.objects.filter(is_active=True).count(),'admin:products_companyproduct_changelist')
    metric('products.view_companyproduct','Low stock',lambda: Product.objects.filter(is_active=True,stock__lte=F('low_stock_threshold')).count(),'admin:products_companyproduct_changelist')
    metric('accounts.view_sellerapplication','Seller applications',lambda: SellerApplication.objects.filter(status='pending').count(),'admin:accounts_sellerapplication_changelist')
    metric('accounts.view_contactmessage','Unread inquiries',lambda: ContactMessage.objects.filter(is_read=False).count(),'admin:accounts_contactmessage_changelist')
    metric('chatbot.view_conversation','AI conversations',lambda: Conversation.objects.count(),'admin:chatbot_conversation_changelist')
    metric('chatbot.view_supportticket','Open support tickets',lambda: SupportTicket.objects.exclude(status='resolved').count(),'admin:chatbot_supportticket_changelist')
    metric('chatbot.view_assistantsettings','AI assistant',lambda: 'Active' if AssistantSettings.current().enabled else 'Disabled','admin:chatbot_assistantsettings_changelist')
    if request.user.has_perm('orders.view_order'):
        context['recent_orders'] = Order.objects.select_related('user')[:6]
    context['commerce_cards'] = cards
    context['commerce_name'] = StoreSettings.current().store_name
    return original_index(request, extra_context=context)
admin.site.index = store_index
