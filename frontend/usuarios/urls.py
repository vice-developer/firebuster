from django.urls import path
from . import views
from .views import CustomLoginView

urlpatterns = [
    path("", views.login_login, name="login"),  # "/" va al login
    path('login/', CustomLoginView.as_view(), name='login'),
    path('crear/', views.crear_usuario, name='crear_usuario'),
    path('modificar/', views.modificar_usuario, name='modificar_usuario'),
]