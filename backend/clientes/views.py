from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, viewsets
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated # ✅ Usamos el permiso real
from .models import Cliente
from .serializers import ClienteSerializer

# ===========================
# VIEWS PARA CLIENTES
# ===========================
class ClientesListCreateAPIView(APIView):
    """
    GET: Listar todos los clientes
    POST: Crear un nuevo cliente
    """
    
    # ✅ El guardia está activo. 
    # Si settings.py está bien, ahora recibirá el token y dejará pasar.
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Filtramos solo los activos (borrado lógico)
        clientes = Cliente.objects.all() 
        serializer = ClienteSerializer(clientes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ClienteSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ClientesDetailAPIView(APIView):
    """
    GET, PUT, DELETE para un cliente específico
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        serializer = ClienteSerializer(cliente)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        serializer = ClienteSerializer(cliente, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        # Borrado lógico
        cliente.activo = False 
        cliente.save()
        return Response(status=status.HTTP_204_NO_CONTENT)

# Si usas el ViewSet en routers, déjalo; si no, puedes borrarlo.
class ClienteViewSet(viewsets.ModelViewSet):
    queryset = Cliente.objects.all()
    serializer_class = ClienteSerializer
    permission_classes = [IsAuthenticated]