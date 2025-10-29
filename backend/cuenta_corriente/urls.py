from django.urls import path
from . import views
from .views import cuenta_corriente

urlpatterns = [
    path('', views.cuenta_corriente, name='cuenta_corriente'),   # http://127.0.0.1:8000/cuenta_corriente/
    path('', cuenta_corriente, name='cuenta_corriente'),
]