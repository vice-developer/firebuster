from django.db import models
<<<<<<< HEAD
import secrets 

class Estados(models.Model):
    nombre = models.CharField(max_length=100)

def __str__(self):
    return self.nombre 

class Vencimientos(models.Model):
    estado_carga = models.ForeignKey(
        Estados, on_delete=models.SET_NULL, null=True, blank=True, related_name="cargas"
    )
    estado_ph = models.ForeignKey(
        Estados, on_delete=models.SET_NULL, null=True, blank=True, related_name="phs"
    )

def __str__(self):
    return f"Vencimiento {self.id} - Cliente {self.id_cliente}"
# Create your models here.
=======
from matafuegos.models import Matafuego

class Vencimiento(models.Model):
    matafuego = models.ForeignKey(Matafuego, on_delete=models.CASCADE, related_name="vencimientos")
    vto_carga = models.DateField(blank=True, null=True)
    estado_carga = models.CharField(
        max_length=20,
        choices=[
            ("vigente", "Vigente"),
            ("vencido", "Vencido"),
        ],
        default="vigente"
    )
    estado_ph = models.CharField(
        max_length=20,
        choices=[
            ("vigente", "Vigente"),
            ("vencido", "Vencido"),
        ],
        default="vigente"
    )

    def __str__(self):
        return f"Vencimiento {self.matafuego.numero_serie}"
>>>>>>> e0d9e0eb5019b11a705e1411665e0df4519c67b7
