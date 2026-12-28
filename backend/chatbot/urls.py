from django.urls import path
from . import views
urlpatterns = [
    path('config/',views.config,name='chatbot-config'),
    path('chat/',views.chat,name='chatbot-chat'),
    path('history/',views.history,name='chatbot-history'),
    path('conversations/',views.conversations,name='chatbot-conversations'),
    path('support/',views.support,name='chatbot-support'),
    path('forget/',views.forget,name='chatbot-forget'),
]
