from django.urls import path
from .views import MovimientoListCreateAPIView, MovimientoDetailAPIView

urlpatterns = [
    path('', MovimientoListCreateAPIView.as_view(), name='movimientos-lista'),
    path('<int:pk>/', MovimientoDetailAPIView.as_view(), name='movimiento-detalle'),
]