from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from usuarios.permissions import IsAdminUser
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from dateutil.relativedelta import relativedelta
from datetime import date
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment

from .models import Matafuego, HistorialMatafuego
from .serializers import MatafuegoSerializer, MatafuegoPapeleraSerializer

CAMPOS_EXCLUIDOS_HISTORIAL = {'actualizado', 'vto_carga', 'vto_ph'}


def _construir_detalle_cambio(old_data, new_data, prefijo="Se modificaron los siguientes datos"):
    """Compara dos snapshots del serializer y devuelve un string descriptivo con los cambios."""
    cambios = [
        f"[{key}] {old_data.get(key)} -> {new_data.get(key)}"
        for key in new_data.keys()
        if key not in CAMPOS_EXCLUIDOS_HISTORIAL and old_data.get(key) != new_data.get(key)
    ]
    return f"{prefijo}:\n" + "\n".join(cambios) if cambios else "Se guardó sin alterar campos visibles."


class ListaYCreaMatafuego(APIView):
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
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.CREACION,
                detalles="Equipo registrado por primera vez.",
                usuario=request.user
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleMatafuego(APIView):
    def get_permissions(self):
        if self.request.method == 'DELETE':
            return [IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        serializer = MatafuegoSerializer(matafuego)
        return Response(serializer.data)

    def put(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        old_data = MatafuegoSerializer(matafuego).data

        serializer = MatafuegoSerializer(matafuego, data=request.data)
        if serializer.is_valid():
            mf = serializer.save(modificado_por=request.user)
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.MODIFICACION,
                detalles=_construir_detalle_cambio(old_data, serializer.data),
                usuario=request.user
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        matafuego = get_object_or_404(Matafuego, pk=pk)
        old_data = MatafuegoSerializer(matafuego).data

        # partial=True permite actualizar solo los campos enviados
        serializer = MatafuegoSerializer(matafuego, data=request.data, partial=True)
        if serializer.is_valid():
            mf = serializer.save(modificado_por=request.user)
            HistorialMatafuego.objects.create(
                matafuego=mf,
                accion=HistorialMatafuego.Acciones.MODIFICACION,
                detalles=_construir_detalle_cambio(old_data, serializer.data, "Actualización Rápida"),
                usuario=request.user
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        # Borrado lógico — el registro permanece en BD con activo=False
        matafuego = get_object_or_404(Matafuego, pk=pk)
        matafuego.activo = False
        matafuego.eliminado_en = timezone.now()
        matafuego.modificado_por = request.user
        matafuego.save()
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

        qs = qs.select_related('cliente').order_by('cliente__apellido', 'cliente__nombre')
        serializer = MatafuegoSerializer(qs, many=True)
        return Response(serializer.data)


class VencimientosAnualesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hoy = date.today()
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

        detalle_por_tipo = Matafuego.objects.filter(
            fecha_carga__gte=inicio_carga,
            fecha_carga__lte=fin_carga
        ).annotate(
            mes_carga=TruncMonth('fecha_carga')
        ).values('mes_carga', 'tipo').annotate(
            cantidad=Count('id_matafuego')
        ).order_by('mes_carga', 'tipo')

        resultados = []
        for i in range(12):
            mes_objetivo = hoy + relativedelta(months=i)
            mes_objetivo_carga = mes_objetivo - relativedelta(years=1)

            total = next(
                (item['total'] for item in matafuegos_en_rango
                 if item['mes_carga'] and
                 item['mes_carga'].year == mes_objetivo_carga.year and
                 item['mes_carga'].month == mes_objetivo_carga.month),
                0
            )

            tipos = {
                item['tipo'] if item['tipo'] else 'Sin tipo': item['cantidad']
                for item in detalle_por_tipo
                if item['mes_carga'] and
                item['mes_carga'].year == mes_objetivo_carga.year and
                item['mes_carga'].month == mes_objetivo_carga.month
            }

            resultados.append({
                "mes": mes_objetivo.strftime("%Y-%m"),
                "total": total,
                "detalle_tipos": tipos
            })

        return Response(resultados)


class AlertasDescarteView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hoy = date.today()
        # Alerta por antigüedad: 19 años o más (para cambiar antes de los 20)
        limite_fabricacion = hoy.year - 19
        # Alerta PH: vence en los próximos 3 meses o ya vencido
        limite_ph_alerta = hoy - relativedelta(years=4, months=9)

        qs = Matafuego.objects.filter(
            Q(fecha_fabricacion__lte=limite_fabricacion) |
            Q(fecha_ph__lte=limite_ph_alerta)
        ).select_related('cliente').order_by('fecha_fabricacion', 'fecha_ph')

        serializer = MatafuegoSerializer(qs, many=True)
        return Response(serializer.data)


class ExportarMatafuegosExcelView(APIView):
    """Exporta matafuegos a Excel. Acepta ?cliente_id=<id> para filtrar por cliente."""
    permission_classes = [IsAuthenticated]

    HEADERS = [
        "ID", "Cliente", "Marca", "N\u00b0 Serie", "Tipo", "Kilos",
        "A\u00f1o Fab.", "Fecha Carga", "Vto. Carga", "Fecha PH",
        "Vto. PH", "Ubicaci\u00f3n", "Estado Pago", "Entregado", "Observaciones"
    ]
    HEADER_COLOR = "C0392B"

    def get(self, request):
        cliente_id = request.query_params.get('cliente_id')

        qs = Matafuego.objects.select_related('cliente')
        if cliente_id:
            qs = qs.filter(cliente_id=cliente_id)
        qs = qs.order_by('cliente__apellido', 'cliente__nombre', 'id_matafuego')

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Matafuegos"

        header_fill = PatternFill("solid", fgColor=self.HEADER_COLOR)
        header_font = Font(bold=True, color="FFFFFF")

        for col, header in enumerate(self.HEADERS, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center")

        for mf in qs:
            vto_carga = (mf.fecha_carga + relativedelta(years=1)) if mf.fecha_carga else None
            vto_ph = (mf.fecha_ph + relativedelta(years=5)) if mf.fecha_ph else None
            ws.append([
                mf.id_matafuego,
                str(mf.cliente),
                mf.marca or "",
                mf.numero_serie or "",
                mf.tipo or "",
                float(mf.kilos) if mf.kilos else "",
                mf.fecha_fabricacion or "",
                mf.fecha_carga.strftime("%m/%Y") if mf.fecha_carga else "",
                vto_carga.strftime("%m/%Y") if vto_carga else "",
                mf.fecha_ph.strftime("%m/%Y") if mf.fecha_ph else "",
                vto_ph.strftime("%m/%Y") if vto_ph else "",
                mf.ubicacion or "",
                mf.estado_pago or "",
                "S\u00ed" if mf.entregado else "No",
                mf.observaciones or "",
            ])

        for col in ws.columns:
            max_len = max(len(str(cell.value or "")) for cell in col)
            ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        filename = f"matafuegos_cliente_{cliente_id}.xlsx" if cliente_id else "matafuegos_todos.xlsx"
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        wb.save(response)
        return response


class PapeleraMatafuegosAPIView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        matafuegos_borrados = (
            Matafuego.todos.filter(activo=False)
            .select_related('cliente', 'modificado_por')
            .order_by('-eliminado_en', '-id_matafuego')
        )
        serializer = MatafuegoPapeleraSerializer(matafuegos_borrados, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RestaurarMatafuegoAPIView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        matafuego = get_object_or_404(Matafuego.todos.select_related('cliente'), pk=pk, activo=False)

        # Regla de integridad: Si el cliente está inactivo en la papelera, no se puede restaurar
        if not matafuego.cliente.activo:
            return Response(
                {
                    "error": (
                        f"No se puede restaurar este matafuego porque su cliente asignado "
                        f"('{matafuego.cliente}') se encuentra en la papelera. "
                        f"Restaura primero al cliente."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        matafuego.activo = True
        matafuego.eliminado_en = None
        matafuego.modificado_por = request.user
        matafuego.save()

        HistorialMatafuego.objects.create(
            matafuego=matafuego,
            accion=HistorialMatafuego.Acciones.MODIFICACION,
            detalles="Equipo restaurado desde la papelera de reciclaje.",
            usuario=request.user
        )

        identificador = matafuego.numero_serie or f"ID #{matafuego.id_matafuego}"
        return Response({
            "mensaje": f"Matafuego {identificador} ({matafuego.marca}) restaurado con éxito.",
            "id": matafuego.id_matafuego
        }, status=status.HTTP_200_OK)

