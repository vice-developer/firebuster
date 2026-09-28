from django.urls import path
from .views import (
    ListaYCreaMatafuego,
    DetalleMatafuego,
    VencimientosAPIView,
    VencimientosAnualesView,
    AlertasDescarteView,
    ExportarMatafuegosExcelView,
)

urlpatterns = [
    path('', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    path('vencimientos/', VencimientosAPIView.as_view(), name='matafuegos-vencimientos'),
    path('metricas/vencimientos-anuales/', VencimientosAnualesView.as_view(), name='metricas-vencimientos-anuales'),
    path('metricas/alertas-descarte/', AlertasDescarteView.as_view(), name='metricas-alertas-descarte'),
    # Exportación a Excel — ?cliente_id=<id> opcional
    path('exportar-excel/', ExportarMatafuegosExcelView.as_view(), name='matafuegos-exportar-excel'),
    path('<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
]