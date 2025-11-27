from django.urls import path
from .views import ListaYCreaUsuario, DetalleUsuario, LoginView

urlpatterns = [
    # ✅ Ruta para: /api/usuarios/ (Lista y Crear)
    path('', ListaYCreaUsuario.as_view(), name='usuarios-lista'),

    # ✅ Ruta para: /api/usuarios/1/ (Detalle, Editar, Borrar)
    path('<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),

    # ✅ Ruta para: /api/usuarios/login/ (Login específico)
    # (Aunque ya tenemos una global, dejamos esta por orden interno de la app)
    path('login/', LoginView.as_view(), name='login'),
]