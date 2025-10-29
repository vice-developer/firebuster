from django.urls import path
from . import views
from .views import vencimientos

urlpatterns = [
    path('', views.vencimientos, name='vencimientos'),   # http://127.0.0.1:8000/vencimientos/
    path('', vencimientos, name='vencimientos'),
]    