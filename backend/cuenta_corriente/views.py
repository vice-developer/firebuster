from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

<<<<<<< HEAD
def cuenta_corriente(request):
    return render(request, "cuenta_corriente/cuenta_corriente.html", {"active_page": "cuenta_corriente"})
# Create your views here.
=======
from .models import Movimiento
from .serializers import MovimientoSerializer

# Listar y crear movimientos
class ListaYCreaMovimiento(APIView):

    def get(self, request):
        movimientos = Movimiento.objects.all().order_by('id')
        serializer = MovimientoSerializer(movimientos, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = MovimientoSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# Operaciones sobre un movimiento específico
class DetalleMovimiento(APIView):

    def get(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento)
        return Response(serializer.data)

    def put(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        serializer = MovimientoSerializer(movimiento, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        movimiento = get_object_or_404(Movimiento, pk=pk)
        movimiento.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
