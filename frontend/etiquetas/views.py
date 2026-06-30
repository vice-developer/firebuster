from django.shortcuts import render

def etiquetas_view(request):
    # Buscamos el archivo HTML que ya creaste en tu carpeta principal de templates
    return render(request, 'etiquetas.html', {'active_page': 'etiquetas'})
# Create your views here.
