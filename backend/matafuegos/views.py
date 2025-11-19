from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from firebuster.auth import TokenRequiredAuthentication
from .models import Matafuego
from .serializers import MatafuegoSerializer


class ListaYCreaMatafuego(APIView):

    authentication_classes = [TokenRequiredAuthentication]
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

    authentication_classes = [TokenRequiredAuthentication]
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
