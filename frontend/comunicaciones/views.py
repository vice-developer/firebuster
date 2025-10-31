from django.shortcuts import render

def comunicaciones(request):
    return render(request, 'comunicaciones/comunicaciones.html')

# Create your views here.
