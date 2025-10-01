from django.db import models
import secrets 

class Estados(models.Model):
    nombre = models.CharField(max_length=100)

def __str__(self):
    return self.nombre 

class Vencimientos(models.Model):
    id_matafuego = models.ForeignKey(
        "Matafuego", on_delete=models.CASCADE, related_name="vencimientos"
    )
    id_cliente = models.ForeignKey(
        "Cliente", on_delete=models.CASCADE, related_name="vencimientos"
    )
    vto_carga = models.DateField()

    estado_carga = models.ForeignKey(
        Estados, on_delete=models.SET_NULL, null=True, blank=True, related_name="cargas"
    )
    estado_ph = models.ForeignKey(
        Estados, on_delete=models.SET_NULL, null=True, blank=True, related_name="phs"
    )

def __str__(self):
    return f"Vencimiento {self.id} - Matafuego {self.id_matafuego} - Cliente {self.id_cliente}"
# Create your models here.
