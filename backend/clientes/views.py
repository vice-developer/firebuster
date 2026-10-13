from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.utils import timezone
from usuarios.permissions import IsAdminUser
from .models import Cliente
from .serializers import ClienteSerializer, ClientePapeleraSerializer


class ClientesListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        clientes = Cliente.objects.all()
        serializer = ClienteSerializer(clientes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ClienteSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(
                creado_por=request.user,
                modificado_por=request.user
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ClientesDetailAPIView(APIView):
    
    # ✅ LÓGICA DINÁMICA DE PERMISOS
    def get_permissions(self):
        """
        DELETE = Solo Admin
        GET/PUT = Cualquier usuario logueado
        """
        if self.request.method == 'DELETE':
            return [IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        serializer = ClienteSerializer(cliente)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        serializer = ClienteSerializer(cliente, data=request.data)
        if serializer.is_valid():
            serializer.save(modificado_por=request.user)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        cliente = get_object_or_404(Cliente, pk=pk)
        cliente.activo = False
        cliente.eliminado_en = timezone.now()
        cliente.modificado_por = request.user
        cliente.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PapeleraClientesAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        clientes_borrados = Cliente.todos.filter(activo=False).select_related('modificado_por').order_by('-eliminado_en', '-id')
        serializer = ClientePapeleraSerializer(clientes_borrados, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RestaurarClienteAPIView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        cliente = get_object_or_404(Cliente.todos, pk=pk, activo=False)
        cliente.activo = True
        cliente.eliminado_en = None
        cliente.modificado_por = request.user
        cliente.save()
        nombre_completo = f"{cliente.nombre} {cliente.apellido}".strip()
        return Response({
            "mensaje": f"Cliente '{nombre_completo}' restaurado con éxito.",
            "id": cliente.id
        }, status=status.HTTP_200_OK)
