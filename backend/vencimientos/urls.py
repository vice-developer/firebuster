from django.urls import path
<<<<<<< HEAD
from . import views
from .views import vencimientos

urlpatterns = [
    path('', views.vencimientos, name='vencimientos'),   # http://127.0.0.1:8000/vencimientos/
    path('', vencimientos, name='vencimientos'),
]    
=======
from .views import (
    ListaYCreaEstado,
    DetalleEstado,
    ListaYCreaVencimiento,
    DetalleVencimiento,
)

urlpatterns = [
    # Endpoints para Estados
    path('estados/', ListaYCreaEstado.as_view(), name='estados-lista'),
    path('estados/<int:pk>/', DetalleEstado.as_view(), name='estado-detalle'),

    # Endpoints para Vencimientos
    path('vencimientos/', ListaYCreaVencimiento.as_view(), name='vencimientos-lista'),
    path('vencimientos/<int:pk>/', DetalleVencimiento.as_view(), name='vencimiento-detalle'),
]
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
