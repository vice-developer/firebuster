from django.urls import path
# 1. Importamos los nombres de vista correctos
from .views import MovimientoListCreateAPIView, MovimientoDetailAPIView

urlpatterns = [
    # 2. Usamos 'caja/' para que coincida con el JavaScript
    path('caja/', MovimientoListCreateAPIView.as_view(), name='caja-lista'),
    path('caja/<int:pk>/', MovimientoDetailAPIView.as_view(), name='caja-detalle'),
]