from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import (
    RegisterView, ProfileView, NewsletterSubscribeView, ContactMessageView,
    become_seller, buyer_stats, seller_stats, api_health,
)

urlpatterns = [
    path('health/', api_health),
    path('register/', RegisterView.as_view()),
    path('login/', TokenObtainPairView.as_view()),
    path('refresh/', TokenRefreshView.as_view()),
    path('profile/', ProfileView.as_view()),
    path('newsletter/', NewsletterSubscribeView.as_view()),
    path('contact/', ContactMessageView.as_view()),
    path('become-seller/', become_seller),
    path('buyer-stats/', buyer_stats),
    path('seller-stats/', seller_stats),
]
