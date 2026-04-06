from django.urls import path
from .views import ListaYCreaUsuario, DetalleUsuario, LoginView, UsuarioMeView, UsuarioMeModificarView

urlpatterns = [
    # ✅ Ruta para: /api/usuarios/ (Lista y Crear)
    path('', ListaYCreaUsuario.as_view(), name='usuarios-lista'),

    # ✅ Rutas para: /api/usuarios/me/ (Perfil personal)
    path('me/', UsuarioMeView.as_view(), name='usuario-me'),
    path('me/modificar/', UsuarioMeModificarView.as_view(), name='usuario-me-modificar'),

    # ✅ Ruta para: /api/usuarios/1/ (Detalle, Editar, Borrar)
    path('<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),

    # ✅ Ruta para: /api/usuarios/login/ (Login específico)
    path('login/', LoginView.as_view(), name='login'),
]