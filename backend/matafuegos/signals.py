# Signal: crea un mensaje PENDIENTE en comunicaciones cuando el matafuego se recarga.
# El operador decide cuándo enviarlo desde la sección de Comunicaciones.
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver
from dateutil.relativedelta import relativedelta
import logging

from .models import Matafuego

logger = logging.getLogger(__name__)

# Almacena temporalmente la fecha_carga ANTERIOR antes de que se guarde
_fecha_carga_anterior = {}


@receiver(pre_save, sender=Matafuego)
def capturar_fecha_carga_anterior(sender, instance, **kwargs):
    """
    Captura la fecha_carga actual (antes de guardarse) para luego
    poder comparar si cambió en post_save.
    """
    if not instance.pk:
        # Es un objeto nuevo, no hay nada que capturar
        return
    try:
        anterior = Matafuego.todos.get(pk=instance.pk)
        _fecha_carga_anterior[instance.pk] = anterior.fecha_carga
    except Matafuego.DoesNotExist:
        _fecha_carga_anterior[instance.pk] = None


@receiver(post_save, sender=Matafuego)
def preparar_aviso_matafuego_listo(sender, instance, created, **kwargs):
    """
    Crea un borrador de mensaje en Comunicaciones con fue_enviado=False
    SOLO cuando la fecha_carga realmente cambia a un valor nuevo.

    El operador verá el borrador en Pendientes y decidirá enviarlo.
    No se envía nada automáticamente.
    """
    if created:
        _fecha_carga_anterior.pop(instance.pk, None)
        return

    if not instance.fecha_carga:
        _fecha_carga_anterior.pop(instance.pk, None)
        return

    # Comparar con la fecha anterior capturada por pre_save
    fecha_anterior = _fecha_carga_anterior.pop(instance.pk, None)

    # Solo actuar si fecha_carga cambió a un valor diferente
    if instance.fecha_carga == fecha_anterior:
        return  # La fecha no cambió → no crear borrador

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

    _crear_borradores(instance, cliente, asunto, mensaje)


def _crear_borradores(instance, cliente, asunto, mensaje):
    """
    Crea registros Comunicacion con fue_enviado=False para cada canal.
    Deduplicación: usa el matafuego + fecha_carga para evitar duplicados exactos,
    pero permite crear nuevos borradores si la fecha cambió (nueva recarga).
    """
    try:
        from comunicaciones.models import Comunicacion

        for canal in ['email', 'whatsapp']:
            # Deduplicar solo por mensaje exacto (incluye la fecha de carga),
            # así cada recarga distinta genera su propio borrador
            ya_existe = Comunicacion.objects.filter(
                cliente=cliente,
                canal=canal,
                mensaje=mensaje,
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
                    f"(canal={canal}, N/S={instance.numero_serie or instance.id_matafuego})"
                )

    except Exception as e:
        logger.error(f"[Signal] Error al crear borradores de notificación: {e}")
