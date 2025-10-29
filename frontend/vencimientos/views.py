import requests
from django.shortcuts import render
from datetime import date, timedelta

def calcular_estado_vencimiento(vto_carga_str, vto_ph_str):
    """
    Calcula el estado de un matafuego.
    Retorna: 'vencido', 'por_vencer', 'vigente'
    """
    hoy = date.today()
    vencido, por_vencer = False, False

    fechas_vto = []
    try:
        # Añade las fechas de vencimiento a una lista si existen
        if vto_carga_str:
            fechas_vto.append(date.fromisoformat(vto_carga_str))
        if vto_ph_str:
            fechas_vto.append(date.fromisoformat(vto_ph_str))
    except ValueError:
        return 'vigente' # Formato de fecha incorrecto

    if not fechas_vto:
        return 'vigente' # Si no tiene fechas, está vigente

    # Revisa todas las fechas de vencimiento del equipo
    for vto in fechas_vto:
        if vto < hoy:
            vencido = True
            break # Si una está vencida, todo el equipo está "vencido"
        
        # 60 días para "por vencer"
        if (vto - hoy) <= timedelta(days=60): 
            por_vencer = True
    
    if vencido:
        return 'vencido'
    if por_vencer:
        return 'por_vencer'
    return 'vigente'

def agrupar_por_cliente(lista_matafuegos):
    """
    Toma una lista de matafuegos y la agrupa por cliente
    en un diccionario.
    """
    agrupados = {}
    for mf in lista_matafuegos:
        # Usamos el ID del cliente como clave
        cliente_id = mf.get('cliente') 
        if not cliente_id:
            continue # Omitir matafuegos sin cliente

        cliente_nombre = mf.get('cliente_nombre', 'Cliente Desconocido')

        # Si es la primera vez que vemos a este cliente, creamos su entrada
        if cliente_id not in agrupados:
            agrupados[cliente_id] = {
                'cliente_id': cliente_id,
                'cliente_nombre': cliente_nombre,
                'matafuegos': []
            }
        
        # Agregamos el matafuego a la lista de ese cliente
        agrupados[cliente_id]['matafuegos'].append(mf)
    
    return agrupados

def vencimientos(request):
    todos_matafuegos = []
    try:
        # 1. Llamamos a la API de Matafuegos (¡la que ya existe!)
        api_url = 'http://127.0.0.1:8000/api/matafuegos/'
        response = requests.get(api_url)
        response.raise_for_status()
        todos_matafuegos = response.json()
    except requests.exceptions.RequestException as e:
        print(f"Error al conectar con la API de Matafuegos: {e}")
    
    lista_vencidos = []
    lista_por_vencer = []

    # 2. Clasificamos cada matafuego
    for mf in todos_matafuegos:
        # Usamos los campos calculados 'vto_carga' y 'vto_ph' de la API
        estado = calcular_estado_vencimiento(mf.get('vto_carga'), mf.get('vto_ph'))
        
        if estado == 'vencido':
            lista_vencidos.append(mf)
        elif estado == 'por_vencer':
            lista_por_vencer.append(mf)

    # 3. Agrupamos por cliente y pasamos al template
    context = {
        "active_page": "vencimientos",
        "por_vencer_agrupados": agrupar_por_cliente(lista_por_vencer),
        "vencidos_agrupados": agrupar_por_cliente(lista_vencidos),
    }
    
    return render(request, "vencimientos/vencimientos.html", context)