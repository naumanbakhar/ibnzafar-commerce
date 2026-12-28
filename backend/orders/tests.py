from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient
from products.models import Category, Product, StoreSettings
from accounts.models import SellerApplication
from orders.models import Order, Payment, OrderStatusHistory

@override_settings(ALLOWED_HOSTS=['testserver'])
class CommerceTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        U=get_user_model()
        cls.buyer=U.objects.create_user(username='buyer',email='buyer@example.test',password='Test only pass 983!')
        cls.other=U.objects.create_user(username='other',email='other@example.test',password='Test only pass 983!')
        cls.admin=U.objects.create_superuser(username='admin',email='admin@example.test',password='Test only pass 983!')
        cls.seller=U.objects.create_user(username='seller',email='seller@example.test',password='Test only pass 983!',is_seller=True)
        cls.category=Category.objects.create(name='Electronics')
        cls.product=Product.objects.create(name='Demo item',category=cls.category,price=1000,discount_price=900,stock=5,seller=cls.seller)
        cls.settings=StoreSettings.current()
    def setUp(self):
        self.client=APIClient()
        self.client.force_authenticate(self.buyer)
        self.data={'full_name':'Demo Buyer','phone':'03000000000','address':'Example address','payment_method':'cod','items':[{'product':self.product.pk,'quantity':2}]}
    def test_catalog_and_store_settings(self):
        c=APIClient()
        self.assertEqual(c.get('/api/store-settings/').status_code,200)
        self.assertEqual(c.get('/api/products/').status_code,200)
        self.assertEqual(c.get('/api/products/').data['count'],1)
    def test_checkout_authoritative_price_stock_and_history(self):
        self.data['total']=1
        r=self.client.post('/api/orders/',self.data,format='json')
        self.assertEqual(r.status_code,201,r.data)
        self.assertEqual(r.data['total'],'2000.00')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock,3)
        self.assertEqual(Payment.objects.get().status,'pending')
        self.assertEqual(OrderStatusHistory.objects.count(),1)
    def test_duplicate_quantities_cannot_oversell(self):
        self.data['items']=[{'product':self.product.pk,'quantity':3}]*2
        r=self.client.post('/api/orders/',self.data,format='json')
        self.assertEqual(r.status_code,400)
        self.assertEqual(Order.objects.count(),0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock,5)
    def test_invalid_quantities_and_inactive_products(self):
        self.data['items'][0]['quantity']=0
        self.assertEqual(self.client.post('/api/orders/',self.data,format='json').status_code,400)
        self.data['items'][0]['quantity']=1
        Product.objects.filter(pk=self.product.pk).update(is_active=False)
        self.assertEqual(self.client.post('/api/orders/',self.data,format='json').status_code,400)
    def test_order_ownership_and_readonly(self):
        r=self.client.post('/api/orders/',self.data,format='json')
        url=f"/api/orders/{r.data['id']}/"
        self.assertEqual(self.client.patch(url,{'status':'delivered'},format='json').status_code,405)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(url).status_code,404)
    def test_disabled_payment(self):
        self.data.update(payment_method='jazzcash',transaction_id='DEMO')
        self.assertEqual(self.client.post('/api/orders/',self.data,format='json').status_code,400)
    def test_profile_cannot_escalate(self):
        r=self.client.patch('/api/auth/profile/',{'is_seller':True,'wallet_balance':9999,'is_staff':True},format='json')
        self.assertEqual(r.status_code,200)
        self.buyer.refresh_from_db()
        self.assertFalse(self.buyer.is_seller)
        self.assertEqual(self.buyer.wallet_balance,0)
    def test_seller_approval(self):
        r=self.client.post('/api/auth/become-seller/')
        self.assertEqual(r.status_code,200)
        self.assertFalse(r.data['is_seller'])
        self.assertEqual(SellerApplication.objects.get(user=self.buyer).status,'pending')
        self.assertEqual(self.client.get('/api/seller-orders/').status_code,403)
    def test_seller_orders_are_scoped(self):
        self.client.post('/api/orders/',self.data,format='json')
        self.client.force_authenticate(self.seller)
        r=self.client.get('/api/seller-orders/')
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.data['count'],1)
    def test_admin_dashboard_and_payment_mutation_permission(self):
        self.client.force_login(self.admin)
        r=self.client.get('/admin/')
        self.assertEqual(r.status_code,200)
        self.assertContains(r,'STORE CONTROL CENTER')
        self.assertEqual(self.client.get('/admin/products/storesettings/').status_code,200)
    def test_login_jwt(self):
        r=APIClient().post('/api/auth/login/',{'email':'buyer@example.test','password':'Test only pass 983!'},format='json')
        self.assertEqual(r.status_code,200)
        self.assertIn('access',r.data)
    def test_manual_reference_requires_admin_verification(self):
        StoreSettings.objects.filter(pk=1).update(jazzcash_number='03000000000')
        self.data.update(payment_method='jazzcash',transaction_id='TEST-REF-01')
        r=self.client.post('/api/orders/',self.data,format='json')
        self.assertEqual(r.status_code,201,r.data)
        p=Payment.objects.get()
        self.assertEqual(p.status,'awaiting_verification')
        self.assertEqual(self.client.post('/api/orders/',self.data,format='json').status_code,400)
        p.verify(user=self.admin,notes='Test receipt only')
        p.refresh_from_db()
        self.assertEqual(p.status,'verified')
        self.assertEqual(p.order.status,'confirmed')
    def test_new_seller_listing_requires_approval(self):
        self.client.force_authenticate(self.seller)
        r=self.client.post('/api/seller-products/',{'name':'Test new listing','category':self.category.pk,'price':'100','stock':3,'is_active': True},format='json')
        self.assertEqual(r.status_code,201,r.data)
        self.assertFalse(r.data['is_active'])
        self.assertFalse(Product.objects.get(name='Test new listing').is_active)
    def test_anonymous_cannot_order(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/orders/',self.data,format='json').status_code,401)
