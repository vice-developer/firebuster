from django.urls import path
from .views import (
    ListaYCreacionComunicaciones, DetalleComunicacion,
    filtrar_clientes_por_vencimiento, EnviarMasivoView,
    PendientesView, EnviarPendienteView, DescartarPendienteView,
    DescartarAvisoView, EnviarRetiroConsolidadoView
)

urlpatterns = [
    path('', ListaYCreacionComunicaciones.as_view(), name='lista-creacion-comunicaciones'),
    path('<int:pk>/', DetalleComunicacion.as_view(), name='detalle-comunicacion'),
    path('filtrar-vencimientos/', filtrar_clientes_por_vencimiento, name='filtrar-vencimientos'),
    path('enviar-masivo/', EnviarMasivoView.as_view(), name='enviar-masivo'),
    # Pendientes y Retiros (borradores de equipos listos)
    path('pendientes/', PendientesView.as_view(), name='pendientes-comunicaciones'),
    path('pendientes/enviar-consolidado/', EnviarRetiroConsolidadoView.as_view(), name='enviar-retiro-consolidado'),
    path('pendientes/descartar/', DescartarAvisoView.as_view(), name='descartar-aviso-multiple'),
    path('pendientes/<int:pk>/enviar/', EnviarPendienteView.as_view(), name='enviar-pendiente'),
    path('pendientes/<int:pk>/descartar/', DescartarPendienteView.as_view(), name='descartar-pendiente'),
]