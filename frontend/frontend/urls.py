from django.contrib import admin
from django.urls import path, include
from django.shortcuts import redirect
from usuarios.views import login_login 
from django.views.generic.base import RedirectView
from django.views.generic import TemplateView

urlpatterns = [
    path('admin/', admin.site.urls),
    # ✅ 1. Página de Inicio (Landing Page oficial)
    path('', TemplateView.as_view(template_name='inicio.html'), name='inicio'),
    # ✅ 2. Agregamos la ruta DIRECTA para /login/
    path('login/', login_login, name='login'),
    
    # ✅ 3. Dashboard
    path('dashboard/', TemplateView.as_view(template_name='dashboard.html'), name='dashboard'),
    path('papelera/', TemplateView.as_view(template_name='papelera.html'), name='papelera'),

    # Tus otras apps (que ya funcionaban)
    path('usuarios/', include('usuarios.urls')), # Para otras cosas de usuario
    path('clientes/', include('clientes.urls')),
    path('matafuegos/', include('matafuegos.urls')),
    path('cuenta_corriente/', include('cuenta_corriente.urls')),
    path('vencimientos/', include('vencimientos.urls')),
    path('comunicaciones/', include('comunicaciones.urls')),
    path('favicon.ico', RedirectView.as_view(url='/static/images/logo.png', permanent=True)),
    path('etiquetas/', include('etiquetas.urls')),
]