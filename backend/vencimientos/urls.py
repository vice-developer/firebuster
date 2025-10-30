from django.urls import path
from .views import (
    ListaYCreaEstado,
    DetalleEstado,
    ListaYCreaVencimiento,
    DetalleVencimiento,
)

urlpatterns = [
    # Endpoints para Estados
    path('estados/', ListaYCreaEstado.as_view(), name='estados-lista'),
    path('estados/<int:pk>/', DetalleEstado.as_view(), name='estado-detalle'),

    # Endpoints para Vencimientos
    path('vencimientos/', ListaYCreaVencimiento.as_view(), name='vencimientos-lista'),
    path('vencimientos/<int:pk>/', DetalleVencimiento.as_view(), name='vencimiento-detalle'),
]
