from django.shortcuts import render

def comunicaciones(request):
    return render(request, "comunicaciones/comunicaciones.html", {"active_page": "comunicaciones"})
# Create your views here.
