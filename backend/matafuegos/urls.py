from django.urls import path
<<<<<<< HEAD
from . import views
from .views import matafuegos

urlpatterns = [
    path('', views.matafuegos, name='matafuegos'),   # http://127.0.0.1:8000/matafuegos/
    path('', matafuegos, name='matafuegos'),
    path('nuevo/', views.nuevo_matafuego, name='nuevo_matafuego'),
=======
from .views import ListaYCreaMatafuego, DetalleMatafuego

urlpatterns = [
    path('matafuegos/', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    path('matafuegos/<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
]
