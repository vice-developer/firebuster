from django.shortcuts import render
from django.contrib.auth.views import LoginView
from django.urls import reverse_lazy

class CustomLoginView(LoginView):
    template_name = 'usuarios/login.html'  # tu template de login
    redirect_authenticated_user = True      # evita que un usuario logueado vea login
    next_page = reverse_lazy('clientes', 'matafuegos', 'vencimientos', 'cuenta_corriente')   # redirige a la página de c 

# Vista para renderizar login (fuera de clases)
def login_login(request):
    return render(request, "usuarios/login.html")

def crear_usuario(request):
    return render(request, 'usuarios/crear_usuario.html')

def modificar_usuario(request):
    return render(request, 'usuarios/modificar_usuario.html')