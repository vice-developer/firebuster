import os
from django.conf import settings
from django.http import HttpResponse
from reportlab.pdfgen import canvas
from reportlab.lib.units import cm
from matafuegos.models import Matafuego 
from .models import PlantillaEtiqueta

# --- IMPORTACIONES PARA LA API DEL FRONTEND ---
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from .serializers import PlantillaEtiquetaSerializer

class ConfigEtiquetaView(APIView):
    parser_classes = (MultiPartParser, FormParser)

    def get(self, request):
        plantilla = PlantillaEtiqueta.objects.filter(activa=True).first()
        if not plantilla:
            plantilla = PlantillaEtiqueta.objects.create(nombre="Diseño Principal")
        serializer = PlantillaEtiquetaSerializer(plantilla)
        return Response(serializer.data)

    def put(self, request):
        plantilla = PlantillaEtiqueta.objects.filter(activa=True).first()
        if not plantilla:
            plantilla = PlantillaEtiqueta.objects.create(nombre="Diseño Principal")
        serializer = PlantillaEtiquetaSerializer(plantilla, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# =======================================================
# LÓGICA PARA VISTA PREVIA (DATOS DE EJEMPLO)
# =======================================================
def vista_previa_pdf(request):
    """
    Genera un PDF de prueba con datos ficticios para que el usuario
    pueda ver cómo queda el diseño antes de guardar o imprimir.
    """
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = 'inline; filename="vista_previa.pdf"'

    plantilla = PlantillaEtiqueta.objects.filter(activa=True).first()

    ancho = (plantilla.ancho_cm if plantilla else 10.0) * cm
    alto = (plantilla.alto_cm if plantilla else 15.0) * cm

    c = canvas.Canvas(response, pagesize=(ancho, alto))

    def get_coord(campo_x, campo_y, def_x, def_y):
        x = (getattr(plantilla, campo_x) if plantilla else def_x) * cm
        y = (getattr(plantilla, campo_y) if plantilla else def_y) * cm
        return x, y

    # Dibujar fondo si existe
    if plantilla and plantilla.imagen_fondo:
        ruta_imagen = plantilla.imagen_fondo.path
        if os.path.exists(ruta_imagen):
            c.drawImage(ruta_imagen, 0, 0, width=ancho, height=alto)

    c.setFont("Helvetica", 10)

    # Datos de ejemplo para la vista previa
    datos_prueba = [
        ('propietario', "Juan José Pérez", 1, 13),
        ('ubicacion', "Pasillo Central PB", 1, 12),
        ('kilos', "5.0 kg", 1, 11),
        ('fabricacion', "2024", 1, 10),
        ('serie', "FB-998877", 1, 9),
        ('marca', "Firebuster", 1, 8),
        ('tipo', "ABC", 1, 7),
        ('fecha_ph', "01/2024", 1, 6),
        ('vto_ph', "01/2029", 1, 5),
        ('fecha_carga', "05/2024", 1, 4),
        ('vto_carga', "05/2025", 1, 3),
    ]

    for campo, valor, def_x, def_y in datos_prueba:
        cx, cy = get_coord(f'coord_{campo}_x', f'coord_{campo}_y', def_x, def_y)
        c.drawString(cx, cy, valor)

    c.showPage()
    c.save()
    return response


# =======================================================
# LÓGICA PARA GENERAR EL PDF REAL
# =======================================================
def generar_etiquetas_pdf(request):
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = 'inline; filename="etiquetas_imprimir.pdf"'

    plantilla = PlantillaEtiqueta.objects.filter(activa=True).first()

    ancho = (plantilla.ancho_cm if plantilla else 10.0) * cm
    alto = (plantilla.alto_cm if plantilla else 15.0) * cm

    c = canvas.Canvas(response, pagesize=(ancho, alto))
    ids = request.GET.getlist('ids')
    
    if not ids:
        c.drawString(1 * cm, (alto/cm - 1) * cm, "No se seleccionaron matafuegos.")
        c.showPage()
        c.save()
        return response

    matafuegos = Matafuego.objects.filter(id_matafuego__in=ids)

    def get_coord(campo_x, campo_y, def_x, def_y):
        x = (getattr(plantilla, campo_x) if plantilla else def_x) * cm
        y = (getattr(plantilla, campo_y) if plantilla else def_y) * cm
        return x, y

    for m in matafuegos:
        if plantilla and plantilla.imagen_fondo:
            ruta_imagen = plantilla.imagen_fondo.path
            if os.path.exists(ruta_imagen):
                c.drawImage(ruta_imagen, 0, 0, width=ancho, height=alto)

        c.setFont("Helvetica", 10)
        
        # Extraer solo los datos
        propietario = m.cliente.nombre if hasattr(m, 'cliente') and m.cliente else ""
        ubicacion = getattr(m, 'ubicacion', '')
        capacidad = getattr(m, 'kilos', '')
        fabricacion = getattr(m, 'fecha_fabricacion', '')
        extintor_num = getattr(m, 'numero_serie', '')
        marca = getattr(m, 'marca', '')
        tipo = getattr(m, 'tipo', '')
        
        fecha_ph = m.fecha_ph.strftime("%m/%Y") if getattr(m, 'fecha_ph', None) else ''
        vto_ph = m.vto_ph.strftime("%m/%Y") if getattr(m, 'vto_ph', None) else ''
        fecha_carga = m.fecha_carga.strftime("%m/%Y") if getattr(m, 'fecha_carga', None) else ''
        vto_carga = m.vto_carga.strftime("%m/%Y") if getattr(m, 'vto_carga', None) else ''

        # --- IMPRESIÓN LIMPIA: SOLO DATOS ---
        cx, cy = get_coord('coord_propietario_x', 'coord_propietario_y', 1, 13)
        if propietario: c.drawString(cx, cy, propietario) 
        
        cx, cy = get_coord('coord_ubicacion_x', 'coord_ubicacion_y', 1, 12)
        if ubicacion: c.drawString(cx, cy, ubicacion) 
        
        cx, cy = get_coord('coord_kilos_x', 'coord_kilos_y', 1, 11)
        if capacidad: c.drawString(cx, cy, str(capacidad))
        
        cx, cy = get_coord('coord_fabricacion_x', 'coord_fabricacion_y', 1, 10)
        if fabricacion: c.drawString(cx, cy, str(fabricacion))
        
        cx, cy = get_coord('coord_serie_x', 'coord_serie_y', 1, 9)
        if extintor_num: c.drawString(cx, cy, extintor_num)
        
        cx, cy = get_coord('coord_marca_x', 'coord_marca_y', 1, 8)
        if marca: c.drawString(cx, cy, marca)
        
        cx, cy = get_coord('coord_tipo_x', 'coord_tipo_y', 1, 7)
        if tipo: c.drawString(cx, cy, tipo)
        
        cx, cy = get_coord('coord_fecha_ph_x', 'coord_fecha_ph_y', 1, 6)
        if fecha_ph: c.drawString(cx, cy, fecha_ph)
        
        cx, cy = get_coord('coord_vto_ph_x', 'coord_vto_ph_y', 1, 5)
        if vto_ph: c.drawString(cx, cy, vto_ph)
        
        cx, cy = get_coord('coord_fecha_carga_x', 'coord_fecha_carga_y', 1, 4)
        if fecha_carga: c.drawString(cx, cy, fecha_carga)
        
        cx, cy = get_coord('coord_vto_carga_x', 'coord_vto_carga_y', 1, 3)
        if vto_carga: c.drawString(cx, cy, vto_carga)

        c.showPage() 

    c.save()
    return response