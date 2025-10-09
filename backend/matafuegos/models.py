from django.db import models
from clientes.models import Cliente

class Matafuego(models.Model):
    id_matafuego = models.AutoField(primary_key=True)
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="matafuegos")
    marca = models.CharField(max_length=100)
    numero_serie = models.CharField(max_length=100, unique=True)
    fecha_fabricacion = models.IntegerField()
    kilos = models.DecimalField(max_digits=5, decimal_places=2)
    tipo = models.CharField(max_length=100)
    fecha_carga = models.DateField(null=True, blank=True)
    fecha_ph = models.DateField(null=True, blank=True)
    ubicacion = models.CharField(max_length=200, blank=True)
    observaciones = models.TextField(blank=True)

    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.marca} - {self.numero_serie}"
