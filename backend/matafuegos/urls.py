from django.urls import path
from . import views
from .views import matafuegos

urlpatterns = [
    path('', views.matafuegos, name='matafuegos'),   # http://127.0.0.1:8000/matafuegos/
    path('', matafuegos, name='matafuegos'),
    path('nuevo/', views.nuevo_matafuego, name='nuevo_matafuego'),
]
