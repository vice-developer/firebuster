import requests
from django.shortcuts import render
from datetime import date, timedelta

# -----------------------------------------------------------------
# NUEVA LÓGICA DE CÁLCULO
# -----------------------------------------------------------------
def procesar_vencimientos_cliente(matafuegos_cliente):
    """
    Procesa la lista de matafuegos de un cliente y devuelve
    los que tienen problemas, los contadores y los tags de filtro.
    """
    hoy = date.today()
    
    matafuegos_con_problemas = [] # La lista para la sub-tabla
    data_status = set()           # Para los filtros (ej. 'carga-vencido')
    vencidos_count = 0
    por_vencer_count = 0

    if not matafuegos_cliente:
        return 0, 0, '', [] # Cliente sin matafuegos

    # Revisamos cada matafuego individualmente
    for mf in matafuegos_cliente:
        estado_mf = {'problema': None, 'tipo': None} # 'Carga' o 'PH'
        peor_diff = 999999 # Un número "infinito"

        # 1. Chequear Vencimiento de Carga
        vto_carga_str = mf.get('vto_carga')
        if vto_carga_str:
            try:
                diff_carga = (date.fromisoformat(vto_carga_str) - hoy).days
                if diff_carga < peor_diff:
                    peor_diff = diff_carga
                    estado_mf['tipo'] = 'Carga'
            except ValueError: pass

        # 2. Chequear Vencimiento de PH
        vto_ph_str = mf.get('vto_ph')
        if vto_ph_str:
            try:
                diff_ph = (date.fromisoformat(vto_ph_str) - hoy).days
                if diff_ph < peor_diff:
                    peor_diff = diff_ph
                    estado_mf['tipo'] = 'PH'
            except ValueError: pass

        # 3. Asignar el peor estado del matafuego
        if peor_diff < 0:
            estado_mf['problema'] = 'Vencido'
            vencidos_count += 1
            data_status.add(f"{estado_mf['tipo'].lower()}-vencido")
        elif peor_diff <= 60:
            estado_mf['problema'] = 'Por Vencer'
            por_vencer_count += 1
            data_status.add(f"{estado_mf['tipo'].lower()}-por-vencer")

        # 4. Si el matafuego tuvo un problema, lo agregamos a la lista
        if estado_mf['problema']:
            matafuegos_con_problemas.append({
                'marca': mf.get('marca', 'N/A'),
                'numero': mf.get('numero_serie', 'N/A'),
                'tipo': mf.get('tipo', 'N/A'),
                'vto_carga': mf.get('vto_carga', '---'),
                'vto_ph': mf.get('vto_ph', '---'),
                'ubicacion': mf.get('ubicacion', '---'),
                'estado_texto': f"{estado_mf['tipo']} {estado_mf['problema']}" # Ej: "Carga Vencido"
            })

    return vencidos_count, por_vencer_count, ' '.join(data_status), matafuegos_con_problemas
# -----------------------------------------------------------------
# FIN DE LA LÓGICA DE CÁLCULO
# -----------------------------------------------------------------


def comunicaciones(request):
    clientes = []
    matafuegos = []
    error_mensaje = None

    try:
        # Asumimos que la API ya filtra los 'activos=True' (del borrado lógico)
        response_cl = requests.get('http://127.0.0.1:8000/api/clientes/')
        response_cl.raise_for_status()
        clientes = response_cl.json()

        response_mf = requests.get('http://127.0.0.1:8000/api/matafuegos/')
        response_mf.raise_for_status()
        matafuegos = response_mf.json()

    except requests.exceptions.RequestException as e:
        error_mensaje = f"Error al conectar con la API: {e}"
        print(error_mensaje)
    
    # Lista final de clientes que pasaremos al template
    clientes_procesados = []
    
    # Diccionario para agrupar matafuegos por cliente
    matafuegos_por_cliente = {}
    for mf in matafuegos:
        cliente_id = mf.get('cliente')
        if cliente_id not in matafuegos_por_cliente:
            matafuegos_por_cliente[cliente_id] = []
        matafuegos_por_cliente[cliente_id].append(mf)

    # Procesar cada cliente
    for cliente in clientes:
        cliente_id = cliente.get('id')
        sus_matafuegos = matafuegos_por_cliente.get(cliente_id, [])
        
        # Obtenemos los datos procesados
        vencidos_count, por_vencer_count, data_status, lista_problemas = procesar_vencimientos_cliente(sus_matafuegos)
        
        # Solo agregamos el cliente si tiene matafuegos con problemas
        if vencidos_count > 0 or por_vencer_count > 0:
            clientes_procesados.append({
                'id': cliente_id,
                'nombre': f"{cliente.get('nombre', '')} {cliente.get('apellido', '')}",
                'telefono': cliente.get('telefono'),
                'email': cliente.get('email'),
                'data_status': data_status,
                'vencidos_count': vencidos_count,
                'por_vencer_count': por_vencer_count,
                'matafuegos_con_problemas': lista_problemas
            })

    context = {
        'active_page': 'comunicaciones',
        'clientes_procesados': clientes_procesados, # La nueva lista
        'error_mensaje': error_mensaje
    }

    return render(request, 'comunicaciones/comunicaciones.html', context)