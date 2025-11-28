from django.urls import path
from .views import ListaYCreaMatafuego, DetalleMatafuego, VencimientosAPIView

urlpatterns = [
    # ✅ Ruta para: /api/matafuegos/
    path('', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    
    # ✅ Ruta para: /api/matafuegos/vencimientos/
    path('vencimientos/', VencimientosAPIView.as_view(), name='matafuegos-vencimientos'),

    # ✅ Ruta para: /api/matafuegos/1/
    path('<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
]