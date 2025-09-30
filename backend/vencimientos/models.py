from django.db import models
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
