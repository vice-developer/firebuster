from django.urls import path
from .views import ListaYCreaUsuario, DetalleUsuario

urlpatterns = [
    path('usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
]
