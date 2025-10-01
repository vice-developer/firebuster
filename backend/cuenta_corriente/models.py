from django.db import models
from usuarios.models import Usuario  # <-- antes estaba Cliente

class Movimiento(models.Model):
    usuario = models.ForeignKey("usuarios.Usuario", on_delete=models.CASCADE)  # <-- cambio
    fecha = models.DateField()
    concepto = models.CharField(max_length=200)
    ingresos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    egresos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_total = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.concepto} - {self.fecha}"
