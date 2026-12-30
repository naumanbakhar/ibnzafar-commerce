from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient


@override_settings(SESSION_COOKIE_SECURE=False, CSRF_COOKIE_SECURE=False, SECURE_SSL_REDIRECT=False)
class BrowserSessionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email='buyer@example.test', username='buyer', password='Strong-test-password-783'
        )
        self.client = APIClient(enforce_csrf_checks=True)
        self.credentials = {'email': self.user.email, 'password': 'Strong-test-password-783'}

    def csrf(self):
        response = self.client.get('/api/auth/browser/csrf/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('csrftoken', response.cookies)
        return self.client.cookies['csrftoken'].value

    def sign_in(self):
        token = self.csrf()
        response = self.client.post('/api/auth/browser/login/', self.credentials, format='json', HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, 200, response.data)
        self.assertNotIn('access', response.data)
        self.assertNotIn('refresh', response.data)
        self.assertTrue(response.cookies['sessionid']['httponly'])
        return response

    def test_login_requires_csrf(self):
        self.assertEqual(self.client.post('/api/auth/browser/login/', self.credentials, format='json').status_code, 403)

    def test_login_session_and_logout(self):
        self.sign_in()
        self.assertEqual(self.client.get('/api/auth/profile/').data['email'], self.user.email)
        token=self.client.cookies['csrftoken'].value
        self.assertEqual(self.client.post('/api/auth/browser/logout/').status_code,403)
        self.assertEqual(self.client.post('/api/auth/browser/logout/', HTTP_X_CSRFTOKEN=token).status_code,204)
        self.assertEqual(self.client.get('/api/auth/profile/').status_code,401)

    def test_authenticated_mutation_requires_csrf(self):
        self.sign_in()
        data={'phone':'03001234567','is_seller':True,'is_staff':True}
        response=self.client.patch('/api/auth/profile/', data, format='json')
        self.assertEqual(response.status_code,403)
        token=self.client.cookies['csrftoken'].value
        response=self.client.patch('/api/auth/profile/', data, format='json', HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code,200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.phone,'03001234567')
        self.assertFalse(self.user.is_seller)
        self.assertFalse(self.user.is_staff)

    def test_jwt_mobile_login_remains_supported(self):
        client=APIClient()
        response=client.post('/api/auth/login/',self.credentials,format='json')
        self.assertEqual(response.status_code,200)
        client.credentials(HTTP_AUTHORIZATION='Bearer '+response.data['access'])
        self.assertEqual(client.get('/api/auth/profile/').status_code,200)

    def test_login_is_throttled(self):
        token=self.csrf()
        for _ in range(10):
            response=self.client.post('/api/auth/browser/login/',{**self.credentials,'password':'wrong'},format='json',HTTP_X_CSRFTOKEN=token)
            self.assertEqual(response.status_code,401)
        self.assertEqual(self.client.post('/api/auth/browser/login/',self.credentials,format='json',HTTP_X_CSRFTOKEN=token).status_code,429)

    def test_catalog_remains_public(self):
        for endpoint in ('products/','categories/','store-settings/','navbar-items/'):
            self.assertEqual(self.client.get('/api/'+endpoint).status_code,200)
