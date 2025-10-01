<<<<<<< HEAD
=======
from django.db import models
from clientes.models import Cliente

class Matafuego(models.Model):
    id_matafuego = models.AutoField(primary_key=True)
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="matafuegos")
    marca = models.CharField(max_length=100)
    numero_serie = models.CharField(max_length=50, unique=True)
    anio_fabricacion = models.PositiveIntegerField()
    kilos = models.DecimalField(max_digits=5, decimal_places=2)
    tipo_carga = models.CharField(max_length=50)
    fecha_carga = models.DateField(blank=True, null=True)
    vto_carga = models.DateField(blank=True, null=True)
    fecha_ph = models.DateField(blank=True, null=True)
    vto_ph = models.DateField(blank=True, null=True)
    ubicacion = models.CharField(max_length=200, blank=True, null=True)
    observaciones = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.marca} - {self.numero_serie}"
>>>>>>> e0d9e0eb5019b11a705e1411665e0df4519c67b7
