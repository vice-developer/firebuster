from django.urls import path
from .views import ListaYCreaUsuario, DetalleUsuario, LoginView

urlpatterns = [
    path('', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
    path('login/', LoginView.as_view(), name='login'),
]
