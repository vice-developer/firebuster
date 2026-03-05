from django.urls import path
from .views import ListaYCreaMatafuego, DetalleMatafuego, VencimientosAPIView, VencimientosAnualesView, AlertasDescarteView

urlpatterns = [
    # ✅ Ruta para: /api/matafuegos/
    path('', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    
    # ✅ Ruta para: /api/matafuegos/vencimientos/
    path('vencimientos/', VencimientosAPIView.as_view(), name='matafuegos-vencimientos'),
    
    # ✅ Ruta para: /api/matafuegos/metricas/vencimientos-anuales/
    path('metricas/vencimientos-anuales/', VencimientosAnualesView.as_view(), name='metricas-vencimientos-anuales'),

    # ✅ Ruta para: /api/matafuegos/metricas/alertas-descarte/
    path('metricas/alertas-descarte/', AlertasDescarteView.as_view(), name='metricas-alertas-descarte'),

    # ✅ Ruta para: /api/matafuegos/1/
    path('<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
]