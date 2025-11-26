from django.shortcuts import render

def cuenta_corriente(request):
    # Ya no pedimos datos desde aquí. El JavaScript se encarga.
    context = {
        'active_page': 'cuenta_corriente',
    }
    return render(request, 'cuenta_corriente/cuenta_corriente.html', context)