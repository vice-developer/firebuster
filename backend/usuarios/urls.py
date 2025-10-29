from django.urls import path
<<<<<<< HEAD
from . import views
from .views import CustomLoginView

urlpatterns = [
    path("", views.login_login, name="login"),  # "/" va al login
    path('login/', CustomLoginView.as_view(), name='login'),
=======
from .views import ListaYCreaUsuario, DetalleUsuario

urlpatterns = [
    path('usuarios/', ListaYCreaUsuario.as_view(), name='usuarios-lista'),
    path('usuarios/<int:pk>/', DetalleUsuario.as_view(), name='usuario-detalle'),
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
]
