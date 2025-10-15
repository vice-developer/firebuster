from django.shortcuts import render

def cuenta_corriente(request):
    return render(request, "cuenta_corriente/cuenta_corriente.html", {"active_page": "cuenta_corriente"})
# Create your views here.
