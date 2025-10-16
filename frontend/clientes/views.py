import requests
from django.shortcuts import render

def lista_clientes(request):
    try:
        response = requests.get('http://127.0.0.1:8000/api/clientes/')
        response.raise_for_status()  # Lanza error si la respuesta no es 200
        clientes = response.json()
    except requests.exceptions.RequestException:
        clientes = []

    total_clientes = len(clientes)
    return render(request, 'clientes/clientes.html', {
        'clientes': clientes,
        'total_clientes': total_clientes
    })