from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import Estados, Vencimientos
from .serializers import EstadosSerializer, VencimientosSerializer
from django.shortcuts import get_object_or_404

# ===========================
# VIEWS PARA ESTADOS
# ===========================
class EstadosListCreateAPIView(APIView):
    """
    GET: Listar todos los estados
    POST: Crear un nuevo estado
    """
    def get(self, request):
        estados = Estados.objects.all()
        serializer = EstadosSerializer(estados, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = EstadosSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EstadosDetailAPIView(APIView):
    """
    GET: Obtener un estado por ID
    PUT: Actualizar un estado por ID
    DELETE: Eliminar un estado por ID
    """
    def get(self, request, pk):
        estado = get_object_or_404(Estados, pk=pk)
        serializer = EstadosSerializer(estado)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        estado = get_object_or_404(Estados, pk=pk)
        serializer = EstadosSerializer(estado, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        estado = get_object_or_404(Estados, pk=pk)
        estado.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ===========================
# VIEWS PARA VENCIMIENTOS
# ===========================
class VencimientosListCreateAPIView(APIView):
    """
    GET: Listar todos los vencimientos
    POST: Crear un nuevo vencimiento
    """
    def get(self, request):
        vencimientos = Vencimientos.objects.all()
        serializer = VencimientosSerializer(vencimientos, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = VencimientosSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VencimientosDetailAPIView(APIView):
    """
    GET: Obtener un vencimiento por ID
    PUT: Actualizar un vencimiento por ID
    DELETE: Eliminar un vencimiento por ID
    """
    def get(self, request, pk):
        vencimiento = get_object_or_404(Vencimientos, pk=pk)
        serializer = VencimientosSerializer(vencimiento)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        vencimiento = get_object_or_404(Vencimientos, pk=pk)
        serializer = VencimientosSerializer(vencimiento, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        vencimiento = get_object_or_404(Vencimientos, pk=pk)
        vencimiento.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
