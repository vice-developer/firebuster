from django.shortcuts import render

def vencimientos(request):
    return render(request, "vencimientos/vencimientos.html", {"active_page": "vencimientos"})
# Create your views here.
