from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from usuarios.permissions import IsAdminUser 
from .models import Movimiento
from .serializers import MovimientoSerializer, MovimientoPapeleraSerializer


class MovimientoListCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        movimientos = Movimiento.objects.all().order_by('-fecha', '-id')
        serializer = MovimientoSerializer(movimientos, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = MovimientoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(
                creado_por=request.user,
                modificado_por=request.user
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MovimientoDetailAPIView(APIView):
    def get_permissions(self):
        """
        Si intentan BORRAR (DELETE), solo pasa el Admin.
        Para todo lo demás (GET, PUT), pasa cualquier usuario logueado.
        """
        if self.request.method == 'DELETE':
            return [IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(modificado_por=request.user)
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        movimiento = get_object_or_404(Movimiento.todos, pk=pk)
        movimiento.activo = False
        movimiento.modificado_por = request.user
        movimiento.save()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PapeleraMovimientosAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        movimientos_borrados = (
            Movimiento.todos.filter(activo=False)
            .select_related('modificado_por')
            .order_by('-modificado_en', '-id')
        )
        serializer = MovimientoPapeleraSerializer(movimientos_borrados, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RestaurarMovimientoAPIView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        movimiento = get_object_or_404(Movimiento.todos, pk=pk, activo=False)
        movimiento.activo = True
        movimiento.modificado_por = request.user
        movimiento.save()
        return Response({
            "mensaje": f"Movimiento '{movimiento.descripcion}' restaurado con éxito.",
            "id": movimiento.id
        }, status=status.HTTP_200_OK)