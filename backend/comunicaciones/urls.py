from django.urls import path
from .views import ListaYCreacionComunicaciones, DetalleComunicacion, filtrar_clientes_por_vencimiento

urlpatterns = [
    path('comunicaciones/', ListaYCreacionComunicaciones.as_view(), name='comunicaciones-lista'),
    path('comunicaciones/<int:pk>/', DetalleComunicacion.as_view(), name='comunicacion-detalle'),
    path('comunicaciones/filtrar/', filtrar_clientes_por_vencimiento, name='filtrar-clientes-vencimiento'),
    path('enviar/', EnviarComunicacion.as_view(), name='enviar-comunicacion'),
]
