# Signal: crea un mensaje PENDIENTE en comunicaciones cuando el matafuego se carga.
# El operador decide cuándo enviarlo desde la sección de Comunicaciones.
from django.db.models.signals import post_save
from django.dispatch import receiver
from dateutil.relativedelta import relativedelta
import logging

from .models import Matafuego

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Matafuego)
def preparar_aviso_matafuego_listo(sender, instance, created, **kwargs):
    """
    Al actualizar la fecha de carga de un matafuego, crea un borrador
    de mensaje en Comunicaciones con fue_enviado=False.
    El operador lo verá pendiente y decidirá enviarlo manualmente.

    No se envía nada automáticamente.
    Solo se dispara en actualizaciones (no en creación).
    """
    if created:
        return

    if not instance.fecha_carga:
        return

    cliente = instance.cliente

    # Respetar preferencia de notificaciones del cliente
    if not getattr(cliente, 'notificaciones_activas', True):
        return

    vto = instance.fecha_carga + relativedelta(years=1)
    identificador = instance.numero_serie or f"ID {instance.id_matafuego}"

    asunto = "🧯 Su Matafuego está listo para retirar — Firebuster"
    mensaje = (
        f"Estimado/a {cliente.nombre},\n\n"
        f"Su Matafuego está listo para retirar.\n\n"
        f"Equipo N/S: {identificador}\n"
        f"Fecha de carga: {instance.fecha_carga.strftime('%d/%m/%Y')}\n"
        f"Próximo vencimiento: {vto.strftime('%m/%Y')}\n\n"
        f"¡Gracias por confiar en Firebuster!"
    )

    _crear_borradores(cliente, asunto, mensaje)


def _crear_borradores(cliente, asunto, mensaje):
    """
    Crea registros de Comunicacion con fue_enviado=False para cada canal.
    Aparecerán como mensajes PENDIENTES en la sección de Comunicaciones,
    listos para que el operador los revise y envíe cuando corresponda.
    """
    try:
        from comunicaciones.models import Comunicacion

        for canal in ['email', 'whatsapp']:
            # Evitar duplicados: si ya existe un borrador pendiente idéntico, no crear otro
            ya_existe = Comunicacion.objects.filter(
                cliente=cliente,
                canal=canal,
                asunto=asunto,
                fue_enviado=False
            ).exists()

            if not ya_existe:
                Comunicacion.objects.create(
                    cliente=cliente,
                    canal=canal,
                    asunto=asunto,
                    mensaje=mensaje,
                    fue_enviado=False  # PENDIENTE — el operador lo envía manualmente
                )
                logger.info(
                    f"[Signal] Borrador creado para cliente {cliente.id} "
                    f"(canal={canal}, matafuego listo para retirar)"
                )

    except Exception as e:
        logger.error(f"[Signal] Error al crear borradores de notificación: {e}")
