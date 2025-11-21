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


class ListaYCreacionComunicaciones(APIView):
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
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        comunicacion.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
def filtrar_clientes_por_vencimiento(request):
    # mantiene la lógica igual, cómodo
    mes = request.GET.get('mes')
    año = request.GET.get('año')

    if not mes or not año:
        return Response({"error": "Falta mes o año."}, status=400)

    try:
        mes = int(mes)
        año = int(año)
    except:
        return Response({"error": "Mes y año deben ser números."}, status=400)

    matafuegos = Matafuego.objects.filter(
        fecha_ph__year=año,
        fecha_ph__month=mes
    ).select_related('cliente')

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

    return Response(list(clientes_data.values()), status=200)
