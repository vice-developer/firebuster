<<<<<<< HEAD
from django.urls import path
from . import views

urlpatterns = [
    path('', views.clientes, name='clientes'),            # lista de clientes
]
=======
# clientes/urls.py
from django.urls import path
from .views import ClientesListCreateAPIView, ClientesDetailAPIView

urlpatterns = [
    path("clientes/", ClientesListCreateAPIView.as_view(), name="clientes-list-create"),
    path("clientes/<int:pk>/", ClientesDetailAPIView.as_view(), name="clientes-detail"),
]
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
