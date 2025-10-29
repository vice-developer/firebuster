from django.db import models
<<<<<<< HEAD

# Create your models here.
=======
from clientes.models import Cliente 

class Comunicacion(models.Model):
    CANAL_OPCIONES = [
        ('whatsapp', 'WhatsApp'),
        ('email', 'Email'),
    ]

    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name='comunicaciones')
    canal = models.CharField(max_length=20, choices=CANAL_OPCIONES)
    asunto = models.CharField(max_length=200)
    mensaje = models.TextField()
    fecha_envio = models.DateTimeField(auto_now_add=True)
    fue_enviado = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.asunto} - {self.cliente.nombre} ({self.canal})"
>>>>>>> c471bced50b159bb330d64fef6458b6871fdfce3
