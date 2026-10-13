from django.urls import path
from .views import (
    ClientesListCreateAPIView,
    ClientesDetailAPIView,
    PapeleraClientesAPIView,
    RestaurarClienteAPIView,
)

urlpatterns = [
    path('', ClientesListCreateAPIView.as_view(), name='clientes-list-create'),
    path('papelera/', PapeleraClientesAPIView.as_view(), name='clientes-papelera'),
    path('papelera/<int:pk>/restaurar/', RestaurarClienteAPIView.as_view(), name='clientes-papelera-restaurar'),
    path('<int:pk>/', ClientesDetailAPIView.as_view(), name='clientes-detail'),
]