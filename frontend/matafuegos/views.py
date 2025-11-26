from django.shortcuts import render

def matafuegos(request):
    # Ya no cargamos datos aquí. El JavaScript se encarga.
    # Pasamos estructuras vacías para que el HTML no falle al renderizar inicialmente.
    context = {
        "active_page": "matafuegos",
        "matafuegos": [], 
        "clientes": [],
        "stats": {'total': 0, 'vigentes': 0, 'por_vencer': 0, 'vencidos': 0}
    }
    return render(request, "matafuegos/matafuegos.html", context)