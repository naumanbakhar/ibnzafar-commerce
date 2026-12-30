from django.urls import path
from .views import (
    RegisterView, ProfileView, NewsletterSubscribeView, ContactMessageView,
    become_seller, buyer_stats, seller_stats, api_health,
    LoginThrottleView, RefreshThrottleView, BrowserCSRFView, BrowserLoginView, BrowserLogoutView,
)

urlpatterns = [
    path('health/', api_health),
    path('register/', RegisterView.as_view()),
    path('login/', LoginThrottleView.as_view()),
    path('refresh/', RefreshThrottleView.as_view()),
    path('browser/csrf/', BrowserCSRFView.as_view()),
    path('browser/login/', BrowserLoginView.as_view()),
    path('browser/logout/', BrowserLogoutView.as_view()),
    path('profile/', ProfileView.as_view()),
    path('newsletter/', NewsletterSubscribeView.as_view()),
    path('contact/', ContactMessageView.as_view()),
    path('become-seller/', become_seller),
    path('buyer-stats/', buyer_stats),
    path('seller-stats/', seller_stats),
]
