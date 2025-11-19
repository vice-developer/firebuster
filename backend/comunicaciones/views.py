from datetime import datetime

from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.permissions import IsAuthenticated

from firebuster.auth import TokenRequiredAuthentication

from .models import Comunicacion
from .serializers import ComunicacionSerializer
from matafuegos.models import Matafuego
from clientes.models import Cliente


# ------------------------------
# CRUD de Comunicaciones
# ------------------------------

class ListaYCreacionComunicaciones(APIView):
    """Lista todas las comunicaciones o permite crear una nueva."""

    authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        comunicaciones = Comunicacion.objects.all().order_by('-fecha_envio')
        serializer = ComunicacionSerializer(comunicaciones, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = ComunicacionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleComunicacion(APIView):
    """Obtiene, actualiza o elimina una comunicación específica."""

    authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        serializer = ComunicacionSerializer(comunicacion)
        return Response(serializer.data)

    def put(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        serializer = ComunicacionSerializer(comunicacion, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        comunicacion.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------
# Filtro de clientes por vencimiento
# ------------------------------

@api_view(['GET'])
def filtrar_clientes_por_vencimiento(request):

    authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    mes = request.GET.get('mes')
    año = request.GET.get('año')

    if not mes or not año:
        return Response(
            {"error": "Debes enviar los parámetros 'mes' y 'año'."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        mes = int(mes)
        año = int(año)
    except ValueError:
        return Response(
            {"error": "Los parámetros 'mes' y 'año' deben ser números enteros."},
            status=status.HTTP_400_BAD_REQUEST
        )

    matafuegos = Matafuego.objects.filter(
        fecha_ph__year=año,
        fecha_ph__month=mes
    ).select_related('cliente')

    if not matafuegos.exists():
        return Response(
            {"mensaje": "No hay clientes con matafuegos que venzan en esa fecha."},
            status=status.HTTP_200_OK
        )

    clientes_data = {}
    for m in matafuegos:
        c = m.cliente
        if c.id not in clientes_data:
            clientes_data[c.id] = {
                "id": c.id,
                "nombre": f"{c.nombre} {c.apellido}",
                "telefono": c.telefono,
                "email": c.email,
                "matafuegos": []
            }

        clientes_data[c.id]["matafuegos"].append({
            "marca": m.marca,
            "numero_serie": m.numero_serie,
            "fecha_ph": m.fecha_ph
        })

    return Response(list(clientes_data.values()), status=status.HTTP_200_OK)
