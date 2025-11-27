from django.urls import path
from .views import ClientesListCreateAPIView, ClientesDetailAPIView

urlpatterns = [
    # ✅ Usamos '' para que la ruta final sea: /api/clientes/
    path('', ClientesListCreateAPIView.as_view(), name='clientes-list-create'),
    
    # ✅ Usamos '<int:pk>/' para que sea: /api/clientes/1/
    path('<int:pk>/', ClientesDetailAPIView.as_view(), name='clientes-detail'),
]