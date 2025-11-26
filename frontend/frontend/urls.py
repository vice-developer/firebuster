from django.contrib import admin
from django.urls import path, include

# ✅ 1. Importamos la vista de login del frontend
from usuarios.views import login_login 

urlpatterns = [
    path('admin/', admin.site.urls),

    # ✅ 2. Agregamos la ruta DIRECTA para /login/
    path('login/', login_login, name='login'),

    # Tus otras apps (que ya funcionaban)
    path('usuarios/', include('usuarios.urls')), # Para otras cosas de usuario
    path('clientes/', include('clientes.urls')),
    path('matafuegos/', include('matafuegos.urls')),
    path('cuenta_corriente/', include('cuenta_corriente.urls')),
    path('vencimientos/', include('vencimientos.urls')),
    path('comunicaciones/', include('comunicaciones.urls')),
]