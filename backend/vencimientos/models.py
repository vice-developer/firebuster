from django.db import models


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
    vto_carga = models.DateField(null=True, blank=True)
    vto_ph = models.DateField(null=True, blank=True)


def __str__(self):
    return f"Vencimiento {self.id}"
