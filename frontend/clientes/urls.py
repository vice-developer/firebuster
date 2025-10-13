from django.urls import path
from . import views
from .views import clientes

urlpatterns = [
    path('', views.clientes, name='clientes'),   # http://127.0.0.1:8001/clientes/
    path('', clientes, name='clientes'),
]