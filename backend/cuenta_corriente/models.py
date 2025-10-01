from django.db import models
from clientes.models import Cliente   # Importe aca cliente profe, tenia usuario

class Movimiento(models.Model):
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="movimientos")  
    fecha = models.DateField()
    concepto = models.CharField(max_length=200)
    ingresos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    egresos = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    monto_total = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.concepto} - {self.fecha}"
