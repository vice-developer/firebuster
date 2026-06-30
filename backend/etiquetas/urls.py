from django.urls import path
from . import views

urlpatterns = [
    # Ruta para generar el PDF real con IDs de matafuegos
    path('generar-pdf/', views.generar_etiquetas_pdf, name='generar_pdf'),
    
    # Ruta para que el Admin gestione la configuración visual (GET y PUT)
    path('config/', views.ConfigEtiquetaView.as_view(), name='config_etiqueta'),
    
    # NUEVA: Ruta para ver el PDF de prueba con datos de ejemplo
    path('vista-previa/', views.vista_previa_pdf, name='vista_previa_pdf'),
]