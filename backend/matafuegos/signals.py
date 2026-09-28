# Signal: notificación automática al cliente cuando su matafuego está listo para retirar
from django.db.models.signals import post_save
from django.dispatch import receiver
from dateutil.relativedelta import relativedelta
import logging

from .models import Matafuego

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Matafuego)
def notificar_matafuego_listo(sender, instance, created, **kwargs):
    """
    Envía aviso automático al cliente cuando se registra/actualiza la fecha de carga.
    Mensaje: 'Su Matafuego está listo para retirar'.
    Solo se dispara en actualizaciones (no en creación), y si el cliente tiene
    notificaciones_activas = True.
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

    _enviar_por_canales(cliente, asunto, mensaje)


def _enviar_por_canales(cliente, asunto, mensaje):
    """Intenta enviar por email y WhatsApp, registrando cada intento en Comunicacion."""
    try:
        from comunicaciones.services import NotificacionService
        from comunicaciones.models import Comunicacion

        for canal in ['email', 'whatsapp']:
            exito, detalle = NotificacionService.enviar_notificacion(
                cliente, canal, asunto, mensaje
            )
            Comunicacion.objects.create(
                cliente=cliente,
                canal=canal,
                asunto=asunto,
                mensaje=mensaje,
                fue_enviado=exito
            )
            if not exito:
                logger.warning(f"[Signal] Canal {canal} para cliente {cliente.id}: {detalle}")

    except Exception as e:
        logger.error(f"[Signal] Error enviando notificación de matafuego listo: {e}")
