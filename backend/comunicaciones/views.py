from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.permissions import IsAuthenticated

from .models import Comunicacion
from .serializers import ComunicacionSerializer
from .services import NotificacionService
from matafuegos.models import Matafuego


class ListaYCreacionComunicaciones(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        comunicaciones = Comunicacion.objects.all().order_by('-fecha_envio')
        serializer = ComunicacionSerializer(comunicaciones, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = ComunicacionSerializer(data=request.data)
        if serializer.is_valid():
            # Guardar primero la intención de comunicación
            comunicacion = serializer.save(fue_enviado=False, usuario=request.user)
            
            # Intentar enviar
            from .services import NotificacionService
            exito, detalle = NotificacionService.enviar_notificacion(
                comunicacion.cliente,
                comunicacion.canal,
                comunicacion.asunto,
                comunicacion.mensaje
            )
            
            # Actualizar estado
            comunicacion.fue_enviado = exito
            # Podríamos guardar el 'detalle' en un campo de error si existiera en el modelo
            comunicacion.save()
            
            response_data = serializer.data
            response_data['status_envio'] = detalle
            
            return Response(response_data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class DetalleComunicacion(APIView):
    # authentication_classes = [TokenRequiredAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        serializer = ComunicacionSerializer(comunicacion)
        return Response(serializer.data)

    def put(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        serializer = ComunicacionSerializer(comunicacion, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk)
        comunicacion.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
def filtrar_clientes_por_vencimiento(request):
    # mantiene la lógica igual, cómodo
    mes = request.GET.get('mes')
    año = request.GET.get('año')

    if not mes or not año:
        return Response({"error": "Falta mes o año."}, status=400)

    try:
        mes = int(mes)
        año = int(año)
    except:
        return Response({"error": "Mes y año deben ser números."}, status=400)

    matafuegos = Matafuego.objects.filter(
        fecha_ph__year=año,
        fecha_ph__month=mes
    ).select_related('cliente')

    clientes_data = {}
    for m in matafuegos:
        c = m.cliente
        if c.id not in clientes_data:
            clientes_data[c.id] = {
                "id": c.id,
                "nombre": f"{c.nombre} {c.apellido}",
                "telefono": c.telefono,
                "email": c.email,
                "matafuegos": []
            }

        clientes_data[c.id]["matafuegos"].append({
            "marca": m.marca,
            "numero_serie": m.numero_serie,
            "fecha_ph": m.fecha_ph
        })

    return Response(list(clientes_data.values()), status=200)


class EnviarMasivoView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """
        Envío masivo de notificaciones.
        Espera:
        {
            "clientes_ids": [1, 2, 5],
            "canal": "whatsapp" | "email",
            "asunto": "Asunto del mensaje",
            "mensaje": "Mensaje a enviar"
        }
        """
        clientes_ids = request.data.get('clientes_ids', [])
        canal = request.data.get('canal')
        asunto = request.data.get('asunto')
        mensaje = request.data.get('mensaje')

        if not clientes_ids or not canal or not mensaje:
            return Response(
                {"error": "Faltan datos requeridos (clientes_ids, canal, mensaje)"},
                status=status.HTTP_400_BAD_REQUEST
            )

        from clientes.models import Cliente
        from .services import NotificacionService
        
        resultados = {
            "exitosos": 0,
            "fallidos": 0,
            "detalles": []
        }

        # Recuperar clientes
        clientes = Cliente.objects.filter(id__in=clientes_ids)

        for cliente in clientes:
            exito, detalle = NotificacionService.enviar_notificacion(
                cliente, canal, asunto, mensaje
            )
            
            # Guardar registro
            Comunicacion.objects.create(
                cliente=cliente,
                usuario=request.user,
                canal=canal,
                asunto=asunto,
                mensaje=mensaje,
                fue_enviado=exito
            )

            if exito:
                resultados["exitosos"] += 1
            else:
                resultados["fallidos"] += 1
                resultados["detalles"].append(f"Cliente {cliente.id}: {detalle}")

        return Response(resultados, status=status.HTTP_200_OK)


class PendientesView(APIView):
    """
    Lista únicamente los avisos de matafuegos recargados listos para entregar/retirar
    que estén pendientes de envío (fue_enviado=False).
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from django.db.models import Q
        pendientes = (
            Comunicacion.objects
            .filter(fue_enviado=False)
            .filter(Q(asunto__icontains='listo') | Q(mensaje__icontains='listo para retirar'))
            .select_related('cliente', 'usuario')
            .order_by('-fecha_envio')
        )
        serializer = ComunicacionSerializer(pendientes, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class EnviarPendienteView(APIView):
    """Envía un mensaje pendiente específico por su ID."""
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk, fue_enviado=False)

        exito, detalle = NotificacionService.enviar_notificacion(
            comunicacion.cliente,
            comunicacion.canal,
            comunicacion.asunto,
            comunicacion.mensaje
        )

        if exito:
            comunicacion.fue_enviado = True
            comunicacion.usuario = request.user
            comunicacion.save()
            return Response(
                {"mensaje": f"Mensaje enviado correctamente por {comunicacion.canal}."},
                status=status.HTTP_200_OK
            )
        else:
            return Response(
                {"error": f"No se pudo enviar: {detalle}"},
                status=status.HTTP_502_BAD_GATEWAY
            )


class DescartarPendienteView(APIView):
    """Descarta (elimina) un mensaje pendiente sin enviarlo."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        comunicacion = get_object_or_404(Comunicacion, pk=pk, fue_enviado=False)
        comunicacion.delete()
        return Response(
            {"mensaje": "Mensaje pendiente descartado."},
            status=status.HTTP_200_OK
        )


class DescartarAvisoView(APIView):
    """Descarta (elimina) uno o más mensajes pendientes asociados a un aviso de retiro."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ids = request.data.get('ids', [])
        if not ids:
            return Response({"error": "No se proporcionaron IDs."}, status=status.HTTP_400_BAD_REQUEST)

        Comunicacion.objects.filter(id__in=ids, fue_enviado=False).delete()
        return Response(
            {"mensaje": "Aviso pendiente descartado correctamente."},
            status=status.HTTP_200_OK
        )


class EnviarRetiroConsolidadoView(APIView):
    """
    Envía un único mensaje consolidado (por WhatsApp o Email) a un cliente
    notificando uno o múltiples matafuegos listos para retirar,
    y marca todos los borradores asociados como enviados (fue_enviado=True).
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cliente_id = request.data.get('cliente_id')
        canal = request.data.get('canal')  # 'whatsapp' o 'email'
        mensaje = request.data.get('mensaje')
        asunto = request.data.get('asunto', '🧯 Equipos listos para retirar — Firebuster')
        ids = request.data.get('ids', [])  # IDs de comunicaciones asociadas

        if not cliente_id or not canal or not mensaje:
            return Response(
                {"error": "Faltan datos requeridos (cliente_id, canal, mensaje)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        from clientes.models import Cliente
        cliente = get_object_or_404(Cliente, pk=cliente_id)

        exito, detalle = NotificacionService.enviar_notificacion(
            cliente, canal, asunto, mensaje
        )

        if not exito:
            return Response(
                {"error": f"No se pudo enviar por {canal}: {detalle}"},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # Si se enviaron IDs de borradores individuales previos, marcarlos como enviados
        if ids:
            Comunicacion.objects.filter(id__in=ids, fue_enviado=False).update(
                fue_enviado=True,
                usuario=request.user
            )

        # Registrar el mensaje consolidado real en el historial de Comunicacion
        Comunicacion.objects.create(
            cliente=cliente,
            usuario=request.user,
            canal=canal,
            asunto=asunto,
            mensaje=mensaje,
            fue_enviado=True
        )

        return Response(
            {"mensaje": f"Aviso de retiro enviado correctamente a {cliente.nombre} por {canal}."},
            status=status.HTTP_200_OK
        )

