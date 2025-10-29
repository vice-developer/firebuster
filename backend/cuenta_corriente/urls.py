from django.urls import path
<<<<<<< HEAD
from . import views
from .views import cuenta_corriente

urlpatterns = [
    path('', views.cuenta_corriente, name='cuenta_corriente'),   # http://127.0.0.1:8000/cuenta_corriente/
    path('', cuenta_corriente, name='cuenta_corriente'),
]
=======
from .views import ListaYCreaMovimiento, DetalleMovimiento

urlpatterns = [
    path('movimientos/', ListaYCreaMovimiento.as_view(), name='movimientos-lista'),
    path('movimientos/<int:pk>/', DetalleMovimiento.as_view(), name='movimiento-detalle'),
]
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
