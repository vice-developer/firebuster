from django.urls import path
from .views import (
    ListaYCreaEstado,
    DetalleEstado,
    ListaYCreaVencimiento,
    DetalleVencimiento,
)

urlpatterns = [
    # Endpoint: /api/vencimientos/estados/
    path('estados/', ListaYCreaEstado.as_view(), name='estados-lista'),
    path('estados/<int:pk>/', DetalleEstado.as_view(), name='estado-detalle'),

    # Endpoint: /api/vencimientos/
    # (Quitamos el prefijo 'vencimientos/' para evitar duplicados)
    path('', ListaYCreaVencimiento.as_view(), name='vencimientos-lista'),
    path('<int:pk>/', DetalleVencimiento.as_view(), name='vencimiento-detalle'),
]