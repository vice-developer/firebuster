from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import Estado, Vencimiento
from .serializers import EstadoSerializer, VencimientoSerializer

<<<<<<< HEAD
def vencimientos(request):
    return render(request, "vencimientos/vencimientos.html", {"active_page": "vencimientos"})
# Create your views here.
=======

# ===========================
# ESTADOS
# ===========================
class ListaYCreaEstado(APIView):
    # GET → lista todos los estados
    def get(self, request):
        estados = Estado.objects.all().order_by('id')
        serializer = EstadoSerializer(estados, many=True)
        return Response(serializer.data)

    # POST → crea un nuevo estado
    def post(self, request):
        serializer = EstadoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleEstado(APIView):
    # GET → obtiene un estado específico
    def get(self, request, pk):
        estado = get_object_or_404(Estado, pk=pk)
        serializer = EstadoSerializer(estado)
        return Response(serializer.data)

    # PUT → actualiza un estado existente
    def put(self, request, pk):
        estado = get_object_or_404(Estado, pk=pk)
        serializer = EstadoSerializer(estado, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # DELETE → elimina un estado
    def delete(self, request, pk):
        estado = get_object_or_404(Estado, pk=pk)
        estado.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ===========================
# VENCIMIENTOS
# ===========================
class ListaYCreaVencimiento(APIView):
    # GET → lista todos los vencimientos
    def get(self, request):
        vencimientos = Vencimiento.objects.all().order_by('id')
        serializer = VencimientoSerializer(vencimientos, many=True)
        return Response(serializer.data)

    # POST → crea un nuevo vencimiento
    def post(self, request):
        serializer = VencimientoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleVencimiento(APIView):
    # GET → obtiene un vencimiento específico
    def get(self, request, pk):
        vencimiento = get_object_or_404(Vencimiento, pk=pk)
        serializer = VencimientoSerializer(vencimiento)
        return Response(serializer.data)

    # PUT → actualiza un vencimiento existente
    def put(self, request, pk):
        vencimiento = get_object_or_404(Vencimiento, pk=pk)
        serializer = VencimientoSerializer(vencimiento, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # DELETE → elimina un vencimiento
    def delete(self, request, pk):
        vencimiento = get_object_or_404(Vencimiento, pk=pk)
        vencimiento.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
