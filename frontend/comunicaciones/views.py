from django.shortcuts import render

def comunicaciones(request):
    # Ya no llamamos a la API desde aquí. El frontend JS se encargará.
    context = {
        'active_page': 'comunicaciones',
    }
    return render(request, 'comunicaciones/comunicaciones.html', context)