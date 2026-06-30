from django.contrib import admin
from django.urls import path, include
from usuarios.views import LoginView

urlpatterns = [
    path('admin/', admin.site.urls),

    # --- AUTENTICACIÓN ---
    # El JS llama a: /api/login/
    path('api/login/', LoginView.as_view(), name='login'),

    # --- USUARIOS ---
    # (Asegúrate de que backend/usuarios/urls.py tenga las rutas '' y '<int:pk>/')
    path('api/usuarios/', include('usuarios.urls')),

    # --- CLIENTES ---
    # El JS llama a: /api/clientes/
    # Como en clientes/urls.py definimos path('', ...), AQUÍ ponemos el prefijo 'clientes/'
    path('api/clientes/', include('clientes.urls')),

    # --- MATAFUEGOS ---
    # El JS llama a: /api/matafuegos/
    path('api/matafuegos/', include('matafuegos.urls')),

    # --- COMUNICACIONES ---
    path('api/comunicaciones/', include('comunicaciones.urls')),

    # --- CUENTA CORRIENTE ---
    # En cuenta_corriente/urls.py definimos path('caja/', ...), así que aquí va solo 'api/'
    # Resultado final: /api/caja/
    path('api/cuenta_corriente/', include('cuenta_corriente.urls')),    
    # (Eliminamos 'vencimientos' porque acordamos que esa lógica la maneja el frontend
    # consultando a matafuegos, y eliminamos el router para evitar conflictos).
    
    # --- DASHBOARD / PORTADA ---
    path('api/portada/', include('portada.urls')),

    # --- ETIQUETAS ---
    # El JS llama a: /api/etiquetas/generar-pdf/?ids=...
    path('api/etiquetas/', include('etiquetas.urls')),
]