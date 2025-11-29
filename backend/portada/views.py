from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import timedelta
import calendar

from clientes.models import Cliente
from matafuegos.models import Matafuego
from cuenta_corriente.models import Movimiento

class DashboardStatsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # 1. Total Clientes Activos
        total_clientes = Cliente.objects.filter(activo=True).count()

        # 2. Total Matafuegos Activos
        total_matafuegos = Matafuego.objects.filter(activo=True).count()

        # 3. Matafuegos Vencidos vs Vigentes
        # Usamos el manager 'vencidos()' que ya existe en Matafuego
        matafuegos_vencidos = Matafuego.objects.vencidos().count()
        matafuegos_vigentes = total_matafuegos - matafuegos_vencidos

        # 4. Balance de Caja (Ingresos - Egresos)
        ingresos = Movimiento.objects.filter(activo=True, tipo='ingreso').aggregate(total=Sum('monto'))['total'] or 0
        egresos = Movimiento.objects.filter(activo=True, tipo='gasto').aggregate(total=Sum('monto'))['total'] or 0
        balance_caja = ingresos - egresos

        # 5. Proyección de Vencimientos (Próximos 6 meses)
        proyeccion_vencimientos = self.get_proyeccion_vencimientos()

        data = {
            "total_clientes": total_clientes,
            "total_matafuegos": total_matafuegos,
            "matafuegos_vencidos": matafuegos_vencidos,
            "matafuegos_vigentes": matafuegos_vigentes,
            "balance_caja": balance_caja,
            "proyeccion_vencimientos": proyeccion_vencimientos,
        }
        return Response(data)

    def get_proyeccion_vencimientos(self):
        """
        Calcula cuántos matafuegos vencen en cada uno de los próximos 6 meses.
        Agrupa por mes.
        """
        hoy = timezone.now().date()
        proyeccion = []

        for i in range(6):
            # Calcular mes y año para la iteración actual
            fecha_iteracion = hoy + timedelta(days=30 * i) # Aproximación
            mes = fecha_iteracion.month
            anio = fecha_iteracion.year
            nombre_mes = calendar.month_name[mes] # E.g., "January" (depende del locale, mejor usar array fijo si queremos español)
            
            # Nombres en español para asegurar
            nombres_meses = ["", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
            nombre_mes_es = nombres_meses[mes]

            # Definir rango del mes
            # Inicio: primer día del mes
            inicio_mes = fecha_iteracion.replace(day=1)
            # Fin: último día del mes
            _, ultimo_dia = calendar.monthrange(anio, mes)
            fin_mes = fecha_iteracion.replace(day=ultimo_dia)

            # Calcular vencimientos en este rango
            # Carga vence hace 1 año
            rango_carga_inicio = inicio_mes - timedelta(days=365)
            rango_carga_fin = fin_mes - timedelta(days=365)
            
            # PH vence hace 5 años
            rango_ph_inicio = inicio_mes - timedelta(days=365*5)
            rango_ph_fin = fin_mes - timedelta(days=365*5)

            cantidad = Matafuego.objects.filter(activo=True).filter(
                Q(fecha_carga__range=(rango_carga_inicio, rango_carga_fin)) |
                Q(fecha_ph__range=(rango_ph_inicio, rango_ph_fin))
            ).distinct().count()

            proyeccion.append({
                "mes": f"{nombre_mes_es}", # Solo nombre del mes para el gráfico
                "cantidad": cantidad
            })

        return proyeccion
