from django.shortcuts import render

def lista_clientes(request):
    # Solo renderiza el HTML. El JS se encarga de los datos.
    return render(request, 'clientes/clientes.html')