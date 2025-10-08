from django.urls import path
from .views import ListaYCreaMovimiento, DetalleMovimiento

urlpatterns = [
    path('movimientos/', ListaYCreaMovimiento.as_view(), name='movimientos-lista'),
    path('movimientos/<int:pk>/', DetalleMovimiento.as_view(), name='movimiento-detalle'),
]
