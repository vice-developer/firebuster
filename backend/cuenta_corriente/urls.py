from django.urls import path
from .views import (
    MovimientoListCreateAPIView,
    MovimientoDetailAPIView,
    PapeleraMovimientosAPIView,
    RestaurarMovimientoAPIView,
)

urlpatterns = [
    path('', MovimientoListCreateAPIView.as_view(), name='movimientos-lista'),
    path('papelera/', PapeleraMovimientosAPIView.as_view(), name='cuenta-corriente-papelera'),
    path('papelera/<int:pk>/restaurar/', RestaurarMovimientoAPIView.as_view(), name='cuenta-corriente-papelera-restaurar'),
    path('<int:pk>/', MovimientoDetailAPIView.as_view(), name='movimiento-detalle'),
]