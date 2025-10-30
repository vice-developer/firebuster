from rest_framework.views import APIView                # Permite crear vistas manuales para endpoints CRUD
from rest_framework.response import Response           # Permite devolver datos al cliente en JSON
from rest_framework import status                      # Contiene los códigos HTTP (200, 201, 400, 404...)
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404          # Busca un objeto por ID o devuelve 404 si no existe
from .models import Usuario                             # Importa nuestro modelo de usuario propio
from .serializers import UsuarioSerializer, UsuarioTokenObtainPairSerializer             # Importa el serializer que convierte modelo a JSON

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
        usuario = get_object_or_404(Usuario, pk=pk)             # Busca el usuario; si no existe, devuelve 404
        usuario.delete()                                        # Elimina el usuario de la base de datos
        return Response(status=status.HTTP_204_NO_CONTENT)      # Devuelve código 204: eliminado exitosamente, sin contenido
    
class LoginView(TokenObtainPairView):
    serializer_class = UsuarioTokenObtainPairSerializer
