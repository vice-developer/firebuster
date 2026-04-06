from django.urls import path
from .views import ListaYCreacionComunicaciones, DetalleComunicacion, filtrar_clientes_por_vencimiento, EnviarMasivoView

urlpatterns = [
    path('', ListaYCreacionComunicaciones.as_view(), name='lista-creacion-comunicaciones'),
    path('<int:pk>/', DetalleComunicacion.as_view(), name='detalle-comunicacion'),
    path('filtrar-vencimientos/', filtrar_clientes_por_vencimiento, name='filtrar-vencimientos'),
    path('enviar-masivo/', EnviarMasivoView.as_view(), name='enviar-masivo'),
]