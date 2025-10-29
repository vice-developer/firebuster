from django.contrib import admin
from django.urls import path, include
from usuarios.views import ListaYCreaUsuario, DetalleUsuario

urlpatterns = [
    path('admin/', admin.site.urls),

    # Incluye las URLs de frontend de usuarios (login)
    path('', include('usuarios.urls')),  

    # Endpoints de API
    path('api/usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('api/usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
    path('clientes/', include('clientes.urls')), 
    path('matafuegos/', include('matafuegos.urls')),
    path('vencimientos/', include('vencimientos.urls')),
    path('comunicaciones/', include('comunicaciones.urls')),
    path('cuenta_corriente/', include('cuenta_corriente.urls')),
   
]
