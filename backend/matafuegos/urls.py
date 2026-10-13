from django.urls import path
from .views import (
    ListaYCreaMatafuego,
    DetalleMatafuego,
    VencimientosAPIView,
    VencimientosAnualesView,
    AlertasDescarteView,
    ExportarMatafuegosExcelView,
    PapeleraMatafuegosAPIView,
    RestaurarMatafuegoAPIView,
)

urlpatterns = [
    path('', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    path('vencimientos/', VencimientosAPIView.as_view(), name='matafuegos-vencimientos'),
    path('metricas/vencimientos-anuales/', VencimientosAnualesView.as_view(), name='metricas-vencimientos-anuales'),
    path('metricas/alertas-descarte/', AlertasDescarteView.as_view(), name='metricas-alertas-descarte'),
    path('exportar-excel/', ExportarMatafuegosExcelView.as_view(), name='matafuegos-exportar-excel'),
    path('papelera/', PapeleraMatafuegosAPIView.as_view(), name='matafuegos-papelera'),
    path('papelera/<int:pk>/restaurar/', RestaurarMatafuegoAPIView.as_view(), name='matafuegos-papelera-restaurar'),
    path('<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
]