from django.shortcuts import render

def comunicaciones(request):
    context = {
        'active_page': 'comunicaciones'
    }

    return render(request, 'comunicaciones/comunicaciones.html', context)

# Create your views here.
