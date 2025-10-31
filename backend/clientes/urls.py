# clientes/urls.py
from django.urls import path
from .views import ClientesListCreateAPIView, ClientesDetailAPIView

urlpatterns = [
    path("clientes/", ClientesListCreateAPIView.as_view(), name="clientes-list-create"),
    path("clientes/<int:pk>/", ClientesDetailAPIView.as_view(), name="clientes-detail"),
]
