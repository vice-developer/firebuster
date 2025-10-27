from django.contrib import admin
from django.urls import path, include
from usuarios.views import ListaYCreaUsuario, DetalleUsuario, LoginView
from rest_framework import routers
from clientes.views import ClienteViewSet

router = routers.DefaultRouter()
router.register(r'clientes', ClienteViewSet)
                
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('api/usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
    path('api/login/', LoginView.as_view(), name='login'),
    path('api/cuenta_corriente/', include('cuenta_corriente.urls')),
    path('api/', include('clientes.urls')),
    path('api/', include('vencimientos.urls')),
    path('api/', include('matafuegos.urls')),
    path('api/', include(router.urls)),
    path('api/', include('comunicaciones.urls')),

]
