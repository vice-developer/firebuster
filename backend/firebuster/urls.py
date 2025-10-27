from django.contrib import admin
from django.urls import path, include
from usuarios.views import ListaYCreaUsuario, DetalleUsuario, LoginView


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('api/usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
    path('api/login/', LoginView.as_view(), name='login'),
    path('api/cuenta_corriente/', include('cuenta_corriente.urls')),
    path('api/', include('clientes.urls')),
    path('api/', include('vencimientos.urls')),
    path('api/', include('matafuegos.urls')),
<<<<<<< HEAD
    path('api/', include('comunicaciones.urls')),
=======
>>>>>>> parent of 4e00628 (Clientes con conexion de base de datos!)

]
