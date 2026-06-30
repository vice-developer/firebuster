from django.urls import path
from . import views

urlpatterns = [
    path('', views.etiquetas_view, name='etiquetas'),
]