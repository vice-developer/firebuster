from django.shortcuts import render

def matafuegos(request):
    return render(request, "matafuegos/matafuegos.html", {"active_page": "matafuegos"})

def nuevo_matafuego(request):
    return render(request, "matafuegos/matafuegos.html", {"active_page": "matafuegos"})
# Create your views here.
