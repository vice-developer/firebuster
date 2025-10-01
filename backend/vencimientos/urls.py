from django.urls import path
from .views import (
    EstadosListCreateAPIView,
    EstadosDetailAPIView,
    VencimientosListCreateAPIView,
    VencimientosDetailAPIView
)

urlpatterns = [
    # Endpoints para Estados
    path('estados/', EstadosListCreateAPIView.as_view(), name='estados-list-create'),
    path('estados/<int:pk>/', EstadosDetailAPIView.as_view(), name='estados-detail'),

    # Endpoints para Vencimientos
    path('vencimientos/', VencimientosListCreateAPIView.as_view(), name='vencimientos-list-create'),
    path('vencimientos/<int:pk>/', VencimientosDetailAPIView.as_view(), name='vencimientos-detail'),
]
