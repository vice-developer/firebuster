from django.shortcuts import render

def matafuegos(request):
    # Ya no cargamos datos aquí. El JavaScript se encarga.
    # Pasamos estructuras vacías para que el HTML no falle al renderizar inicialmente.
    context = {
        "active_page": "matafuegos",
        "matafuegos": [], 
        "clientes": [],
    }
    return render(request, "matafuegos/matafuegos.html", context)

def qr_reader(request):
    # Pasamos active_page='matafuegos' para que el navbar lo resalte
    return render(request, "matafuegos/qr_reader.html", {"active_page": "matafuegos"})