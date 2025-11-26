from django.shortcuts import render

def vencimientos(request):
    # Ya no buscamos datos aquí. El JavaScript se encarga con el Token.
    context = {
        "active_page": "vencimientos",
    }
    return render(request, "vencimientos/vencimientos.html", context)