<<<<<<< HEAD
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404, render
from .models import Usuario
from .serializers import UsuarioSerializer
from django.contrib.auth.views import LoginView
from django.urls import reverse_lazy

class CustomLoginView(LoginView):
    template_name = 'usuarios/login.html'  # tu template de login
    redirect_authenticated_user = True      # evita que un usuario logueado vea login
    next_page = reverse_lazy('clientes', 'matafuegos', 'vencimientos', 'cuenta_corriente')   # redirige a la página de c 
=======
from rest_framework.views import APIView                # Permite crear vistas manuales para endpoints CRUD
from rest_framework.response import Response           # Permite devolver datos al cliente en JSON
from rest_framework import status                      # Contiene los códigos HTTP (200, 201, 400, 404...)
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404          # Busca un objeto por ID o devuelve 404 si no existe
from .models import Usuario                             # Importa nuestro modelo de usuario propio
from .serializers import UsuarioSerializer, UsuarioTokenObtainPairSerializer             # Importa el serializer que convierte modelo a JSON
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3

class ListaYCreaUsuario(APIView):
    def get(self, request):
        usuarios = Usuario.objects.all().order_by('id')
        serializer = UsuarioSerializer(usuarios, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = UsuarioSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class DetalleUsuario(APIView):
    def get(self, request, pk):
        usuario = get_object_or_404(Usuario, pk=pk)
        serializer = UsuarioSerializer(usuario)
        return Response(serializer.data)

    def put(self, request, pk):
        usuario = get_object_or_404(Usuario, pk=pk)
        serializer = UsuarioSerializer(usuario, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
<<<<<<< HEAD
        usuario = get_object_or_404(Usuario, pk=pk)
        usuario.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

# Vista para renderizar login (fuera de clases)
def login_login(request):
    return render(request, "usuarios/login.html")
=======
        usuario = get_object_or_404(Usuario, pk=pk)             # Busca el usuario; si no existe, devuelve 404
        usuario.delete()                                        # Elimina el usuario de la base de datos
        return Response(status=status.HTTP_204_NO_CONTENT)      # Devuelve código 204: eliminado exitosamente, sin contenido
    
class LoginView(TokenObtainPairView):
    serializer_class = UsuarioTokenObtainPairSerializer
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
