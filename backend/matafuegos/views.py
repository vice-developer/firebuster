from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from .models import Matafuego
from .serializers import MatafuegoSerializer

<<<<<<< HEAD
def matafuegos(request):
    return render(request, "matafuegos/matafuegos.html", {"active_page": "matafuegos"})

def nuevo_matafuego(request):
    return render(request, "matafuegos/matafuegos.html", {"active_page": "matafuegos"})
# Create your views here.
=======
# Listar todos los matafuegos y crear uno nuevo
class ListaYCreaMatafuego(APIView):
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


# Operaciones sobre un matafuego específico
class DetalleMatafuego(APIView):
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
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
