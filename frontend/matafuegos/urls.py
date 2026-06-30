from django.urls import path
from . import views

urlpatterns = [
    path('', views.matafuegos, name='matafuegos'),
    path('qr/', views.qr_reader, name='qr_reader'),
]