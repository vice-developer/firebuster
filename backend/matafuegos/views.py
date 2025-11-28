from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from .models import Matafuego
from .serializers import MatafuegoSerializer


class ListaYCreaMatafuego(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        matafuegos = Matafuego.objects.all().order_by('id_matafuego')
        serializer = MatafuegoSerializer(matafuegos, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = MatafuegoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleMatafuego(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        serializer = MatafuegoSerializer(matafuego)
        return Response(serializer.data)

    def put(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        serializer = MatafuegoSerializer(matafuego, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        matafuego.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class VencimientosAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        estado = request.query_params.get('estado')
        
        if estado == 'vencido':
            qs = Matafuego.objects.vencidos()
        elif estado == 'por_vencer':
            qs = Matafuego.objects.por_vencer()
        else:
            return Response(
                {"error": "Debes especificar ?estado=vencido o ?estado=por_vencer"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Optimización: select_related para traer el cliente en la misma consulta
        qs = qs.select_related('cliente').order_by('cliente__apellido', 'cliente__nombre')
        
        serializer = MatafuegoSerializer(qs, many=True)
        return Response(serializer.data)
