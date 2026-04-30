from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated

from django.utils import timezone
from .models import Matafuego, HistorialMatafuego
from .serializers import MatafuegoSerializer


class ListaYCreaMatafuego(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        matafuegos = Matafuego.objects.all().order_by('id_matafuego')
        serializer = MatafuegoSerializer(matafuegos, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = MatafuegoSerializer(data=request.data)
        if serializer.is_valid():
            mf = serializer.save(
                creado_por=request.user,
                modificado_por=request.user
            )
            
            # Auditoría de Creación
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.CREACION,
                detalles="Equipo registrado por primera vez.",
                usuario=request.user
            )
            
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleMatafuego(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        serializer = MatafuegoSerializer(matafuego)
        return Response(serializer.data)

    def put(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        
        # Clonamos el estado anterior para comparar (usamos el serializer para facilitar lectura)
        old_data = MatafuegoSerializer(matafuego).data
        
        serializer = MatafuegoSerializer(matafuego, data=request.data)
        if serializer.is_valid():
            mf = serializer.save(modificado_por=request.user)
            
            # Comparar cambios para el historial
            new_data = serializer.data
            cambios = []
            for key in new_data.keys():
                # Ignoramos campos que cambian automáticamente o no queremos trackear
                if key in ['actualizado', 'vto_carga', 'vto_ph']: 
                    continue
                if old_data.get(key) != new_data.get(key):
                    cambios.append(f"[{key}] {old_data.get(key)} -> {new_data.get(key)}")
            
            detalles_cambio = "Se modificaron los siguientes datos: \n" + "\n".join(cambios) if cambios else "Se guardó sin alterar campos visibles."
            
            # Auditoría de Modificación
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.MODIFICACION,
                detalles=detalles_cambio,
                usuario=request.user
            )
            
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        
        old_data = MatafuegoSerializer(matafuego).data
        
        # partial=True permite actualizar solo los campos enviados (ej. solo 'entregado' o 'fecha_carga')
        serializer = MatafuegoSerializer(matafuego, data=request.data, partial=True)
        if serializer.is_valid():
            mf = serializer.save(modificado_por=request.user)
            
            new_data = serializer.data
            cambios = []
            for key in request.data.keys():
                if key in ['actualizado', 'vto_carga', 'vto_ph']: 
                    continue
                if old_data.get(key) != new_data.get(key):
                    cambios.append(f"[{key}] {old_data.get(key)} -> {new_data.get(key)}")
            
            detalles_cambio = "Actualización Rápida: \n" + "\n".join(cambios) if cambios else "Actualización sin alterar campos visibles."
            
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.MODIFICACION,
                detalles=detalles_cambio,
                usuario=request.user
            )
            
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        # BORRADO LÓGICO
        matafuego = get_object_or_404(Matafuego, pk=pk)
        matafuego.activo = False
        matafuego.eliminado_en = timezone.now()
        matafuego.modificado_por = request.user
        matafuego.save()
        
        # Auditoría de Eliminación
        HistorialMatafuego.objects.create(
            matafuego=matafuego,
            accion=HistorialMatafuego.Acciones.ELIMINACION,
            detalles="Se dio de baja técnica (Borrado lógico).",
            usuario=request.user
        )
        
        return Response(status=status.HTTP_204_NO_CONTENT)


class VencimientosAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        estado = request.query_params.get('estado')
        
        if estado == 'vencido':
            qs = Matafuego.objects.vencidos()
        elif estado == 'por_vencer':
            qs = Matafuego.objects.por_vencer()
        else:
            return Response(
                {"error": "Debes especificar ?estado=vencido o ?estado=por_vencer"},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        # Optimización: select_related para traer el cliente en la misma consulta
        qs = qs.select_related('cliente').order_by('cliente__apellido', 'cliente__nombre')
        
        serializer = MatafuegoSerializer(qs, many=True)
        return Response(serializer.data)


from django.db.models import Count
from django.db.models.functions import TruncMonth
from dateutil.relativedelta import relativedelta
from datetime import date

class VencimientosAnualesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # We need to forecast the expirations for the next 12 months.
        # Since vto_carga is not in DB (it's a serializer method), we group by fecha_carga 
        # and shift the months forward by +1 year in python, OR we calculate the range of fecha_carga
        # that corresponds to expirations in the next 12 months.
        
        hoy = date.today()
        # The expiration is fecha_carga + 1 year.
        # So things expiring between today and today+1year 
        # are things charged between today-1year and today.
        
        inicio_carga = hoy - relativedelta(years=1)
        fin_carga = hoy - relativedelta(years=1) + relativedelta(months=11)
        
        matafuegos_en_rango = Matafuego.objects.filter(
            fecha_carga__gte=inicio_carga,
            fecha_carga__lte=fin_carga
        ).annotate(
            mes_carga=TruncMonth('fecha_carga')
        ).values('mes_carga').annotate(
            total=Count('id_matafuego')
        ).order_by('mes_carga')
        
        # Format the response
        # It's better to build an array of the next 12 months and fill in the blanks
        
        resultados = []
        for i in range(12):
            mes_objetivo = hoy + relativedelta(months=i)
            mes_objetivo_carga = mes_objetivo - relativedelta(years=1)
            
            # Find in our query if we have a match
            # mes_carga comes as a date object like 2024-03-01
            total = 0
            for item in matafuegos_en_rango:
                if item['mes_carga'] and item['mes_carga'].year == mes_objetivo_carga.year and item['mes_carga'].month == mes_objetivo_carga.month:
                    total = item['total']
                    break
                    
            resultados.append({
                "mes": mes_objetivo.strftime("%Y-%m"),
                "total": total
            })
            
        return Response(resultados)

from django.db.models import Q

class AlertasDescarteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hoy = date.today()
        
        # 1. Antigüedad: 19 años o más (para cambiar antes de los 20)
        limite_fabricacion = hoy.year - 19
        
        # 2. PH por vencer en los próximos 3 meses o ya vencido
        # PH dura 5 años = vencimiento_ph es fecha_ph + 5 años
        # Alerta si: fecha_ph + 5 años <= hoy + 3 meses
        # equivale a: fecha_ph <= hoy - 4 años y 9 meses
        limite_ph_alerta = hoy - relativedelta(years=4, months=9)
        
        # Usamos Q objects para combinar condiciones
        qs = Matafuego.objects.filter(
            Q(fecha_fabricacion__lte=limite_fabricacion) |
            Q(fecha_ph__lte=limite_ph_alerta)
        ).select_related('cliente').order_by('fecha_fabricacion', 'fecha_ph')
        
        serializer = MatafuegoSerializer(qs, many=True)
        return Response(serializer.data)
