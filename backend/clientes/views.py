from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, viewsets
from django.shortcuts import get_object_or_404
from .models import Cliente
from .serializers import ClienteSerializer

<<<<<<< HEAD
def clientes(request):
    return render(request, "clientes/clientes.html", {"active_page": "clientes"})


# Create your views here.
=======

# ===========================
# VIEWS PARA CLIENTES
# ===========================
class ClientesListCreateAPIView(APIView):
    """
    GET: Listar todos los clientes
    POST: Crear un nuevo cliente
    """
    def get(self, request):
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
    GET: Obtener un cliente por ID
    PUT: Actualizar un cliente por ID
    DELETE: Eliminar un cliente por ID
    """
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
        cliente.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    
    
class ClienteViewSet(viewsets.ModelViewSet):
    queryset = Cliente.objects.all()
    serializer_class = ClienteSerializer
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
