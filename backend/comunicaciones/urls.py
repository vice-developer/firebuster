from django.urls import path
<<<<<<< HEAD
from . import views
from .views import comunicaciones

urlpatterns = [
    path('', views.comunicaciones, name='comunicaciones'),   # http://127.0.0.1:8000/comunicaciones/
]
=======
from .views import ListaYCreacionComunicaciones, DetalleComunicacion, filtrar_clientes_por_vencimiento

urlpatterns = [
    path('comunicaciones/', ListaYCreacionComunicaciones.as_view(), name='comunicaciones-lista'),
    path('comunicaciones/<int:pk>/', DetalleComunicacion.as_view(), name='comunicacion-detalle'),
    path('comunicaciones/filtrar/', filtrar_clientes_por_vencimiento, name='filtrar-clientes-vencimiento'),
]
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
