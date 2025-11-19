from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from firebuster.auth import TokenRequiredAuthentication
from .models import Movimiento
from .serializers import MovimientoSerializer


class MovimientoListCreateAPIView(APIView):

    authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        movimientos = Movimiento.objects.all().order_by('-fecha')
        serializer = MovimientoSerializer(movimientos, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = MovimientoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(
                creado_por=request.user if request.user.is_authenticated else None,
                modificado_por=request.user if request.user.is_authenticated else None
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class MovimientoDetailAPIView(APIView):

    authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(
                modificado_por=request.user if request.user.is_authenticated else None
            )
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        movimiento = get_object_or_404(Movimiento.todos, pk=pk)
        movimiento.activo = False
        movimiento.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
