from django.urls import path
from . import views
from .views import comunicaciones

urlpatterns = [
    path('', views.comunicaciones, name='comunicaciones'),   # http://127.0.0.1:8000/comunicaciones/
]