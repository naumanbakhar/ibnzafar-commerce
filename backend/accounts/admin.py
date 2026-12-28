from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Newsletter, ContactMessage


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['email', 'username', 'phone', 'wallet_balance', 'is_seller', 'is_staff']
    add_fieldsets = ((None, {'classes':('wide',),'fields':('email','username','password1','password2')}),)
    search_fields = ('email','username')
    ordering = ('email',)
    fieldsets = UserAdmin.fieldsets + (
        ('Extra Info', {'fields': ('phone', 'address', 'wallet_balance', 'is_seller')}),
    )


@admin.register(Newsletter)
class NewsletterAdmin(admin.ModelAdmin):
    list_display = ['email', 'subscribed_at', 'is_active']
    list_filter = ['is_active']
    search_fields = ['email']


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subject', 'created_at', 'is_read']
    list_filter = ['is_read']
    search_fields = ['name', 'email', 'subject']
    readonly_fields = ['created_at']


from .models import SellerApplication
@admin.register(SellerApplication)
class SellerApplicationAdmin(admin.ModelAdmin):
    list_display = ('user', 'status', 'submitted_at')
    list_filter = ('status',)
    search_fields = ('user__username', 'user__email')
    readonly_fields = ('user', 'submitted_at')

    def has_add_permission(self, request):
        return False

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        obj.user.is_seller = obj.status == 'approved'
        obj.user.save(update_fields=['is_seller'])
        if obj.status != 'approved':
            from products.models import Product
            Product.objects.filter(seller=obj.user).update(is_active=False)
