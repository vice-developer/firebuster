from django.urls import path
from .views import ListaYCreacionComunicaciones, DetalleComunicacion, filtrar_clientes_por_vencimiento

urlpatterns = [
    # Endpoint: /api/comunicaciones/
    path('', ListaYCreacionComunicaciones.as_view(), name='comunicaciones-lista'),
    
    # Endpoint: /api/comunicaciones/1/
    path('<int:pk>/', DetalleComunicacion.as_view(), name='comunicacion-detalle'),
    
    # Endpoint: /api/comunicaciones/filtrar/
    path('filtrar/', filtrar_clientes_por_vencimiento, name='filtrar-clientes-vencimiento'),
]