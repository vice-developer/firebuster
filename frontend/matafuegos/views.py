import requests
from django.shortcuts import render
from datetime import date, timedelta

def calcular_estado(vto_carga_str, vto_ph_str):
    """
    Calcula el estado (vencido, por_vencer, vigente) 
    para las tarjetas de resumen.
    """
    hoy = date.today()
    vencido, por_vencer = False, False

    fechas_vto = []
    try:
        if vto_carga_str:
            fechas_vto.append(date.fromisoformat(vto_carga_str))
        if vto_ph_str:
            fechas_vto.append(date.fromisoformat(vto_ph_str))
    except ValueError:
        # En caso de formato de fecha incorrecto
        return 'vigente' 

    if not fechas_vto:
        return 'vigente' # Si no tiene fechas, se considera vigente

    for vto in fechas_vto:
        if vto < hoy:
            vencido = True
            break
        # Usamos 60 días como "próximo a vencer"
        if (vto - hoy) <= timedelta(days=60): 
            por_vencer = True
    
    if vencido:
        return 'vencido'
    if por_vencer:
        return 'por_vencer'
    return 'vigente'

def matafuegos(request):
    matafuegos = []
    clientes = []
    stats = {'total': 0, 'vigentes': 0, 'por_vencer': 0, 'vencidos': 0}

    try:
        # 1. Obtener Matafuegos de la API del backend
        api_url_mf = 'http://127.0.0.1:8000/api/matafuegos/'
        response_mf = requests.get(api_url_mf)
        response_mf.raise_for_status()
        matafuegos = response_mf.json()
        
        # 2. Obtener Clientes de la API (para el selector del modal)
        api_url_cl = 'http://127.0.0.1:8000/api/clientes/'
        response_cl = requests.get(api_url_cl)
        response_cl.raise_for_status()
        clientes = response_cl.json()

        # 3. Calcular Estadísticas para las cards
        stats['total'] = len(matafuegos)
        for mf in matafuegos:
            # Usamos los campos 'vto_carga' y 'vto_ph' que nos dio la API
            estado = calcular_estado(mf.get('vto_carga'), mf.get('vto_ph'))
            
            if estado == 'vencido':
                stats['vencidos'] += 1
            elif estado == 'por_vencer':
                stats['por_vencer'] += 1
            else:
                stats['vigentes'] += 1
                
    except requests.exceptions.RequestException as e:
        print(f"Error al conectar con la API: {e}")
        # Aquí podrías pasar un mensaje de error al template

    context = {
        "active_page": "matafuegos",
        "matafuegos": matafuegos,
        "clientes": clientes,
        "stats": stats
    }
    
    return render(request, "matafuegos/matafuegos.html", context)