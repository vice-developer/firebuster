from django.urls import path
from .views import ListaYCreaMatafuego, DetalleMatafuego

urlpatterns = [
    path('matafuegos/', ListaYCreaMatafuego.as_view(), name='matafuegos-lista'),
    path('matafuegos/<int:pk>/', DetalleMatafuego.as_view(), name='matafuego-detalle'),
]
