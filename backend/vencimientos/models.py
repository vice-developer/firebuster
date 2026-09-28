from django.db import models
from matafuegos.models import Matafuego
from clientes.models import Cliente
from usuarios.models import Usuario


class Estado(models.Model):
    nombre = models.CharField(max_length=100)

    def __str__(self):
        return self.nombre


class Vencimiento(models.Model):
    # FK corregida: pertenece a Cliente, no a Usuario
    id_matafuego = models.ForeignKey(Matafuego, on_delete=models.CASCADE, related_name='vencimientos')
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name='vencimientos', null=True, blank=True)
    vto_carga = models.DateField(null=True, blank=True)
    vto_ph = models.DateField(null=True, blank=True)
    estado_carga = models.ForeignKey(Estado, on_delete=models.SET_NULL, null=True, blank=True, related_name='estado_carga')
    estado_ph = models.ForeignKey(Estado, on_delete=models.SET_NULL, null=True, blank=True, related_name='estado_ph')

    def __str__(self):
        return f"Vencimiento #{self.id} - Matafuego {self.id_matafuego_id}"
