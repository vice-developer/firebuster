from django.db import models
from django.conf import settings
from clientes.models import Cliente 

class Comunicacion(models.Model):
    CANAL_OPCIONES = [
        ('whatsapp', 'WhatsApp'),
        ('email', 'Email'),
    ]

    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name='comunicaciones')
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="Enviado por")
    canal = models.CharField(max_length=20, choices=CANAL_OPCIONES)
    asunto = models.CharField(max_length=200, blank=True, null=True)
    mensaje = models.TextField()
    fecha_envio = models.DateTimeField(auto_now_add=True)
    fue_enviado = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.asunto} - {self.cliente.nombre} ({self.canal})"
