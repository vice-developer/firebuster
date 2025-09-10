from django.contrib import admin
from django.urls import path
from usuarios.views import ListaYCreaUsuario, DetalleUsuario

urlpatterns = [
    path('admin/', admin.site.urls),

    # Endpoint para listar y crear usuarios
    path('api/usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),

    # Endpoint para operaciones sobre un usuario específico (GET, PUT, DELETE)
    path('api/usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
]
