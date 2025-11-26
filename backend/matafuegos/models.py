from django.db import models
from clientes.models import Cliente

class ActivoManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(activo=True)

class Matafuego(models.Model):
    id_matafuego = models.AutoField(primary_key=True)
    
    # Cliente sigue siendo obligatorio (debe pertenecer a alguien)
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name="matafuegos")
    
    # Marca opcional
    marca = models.CharField(max_length=100, blank=True, default="")
    
    # Número de serie: Opcional, pero si existe debe ser único.
    # Usamos null=True para permitir múltiples matafuegos sin número.
    numero_serie = models.CharField(max_length=100, null=True, blank=True)
    
    # Datos técnicos opcionales
    fecha_fabricacion = models.IntegerField(null=True, blank=True)
    kilos = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    tipo = models.CharField(max_length=100, blank=True, default="")
    
    # Fechas de servicio (ya eran opcionales)
    fecha_carga = models.DateField(null=True, blank=True)
    fecha_ph = models.DateField(null=True, blank=True)
    
    ubicacion = models.CharField(max_length=200, blank=True, default="")
    observaciones = models.TextField(blank=True, default="")

    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)
    
    # Borrado lógico
    activo = models.BooleanField(default=True, db_index=True)

    objects = ActivoManager()
    todos = models.Manager()
    
    class Meta:
        # Esto dice: La pareja (cliente, numero_serie) debe ser única.
        unique_together = ('cliente', 'numero_serie')
        
    def __str__(self):
        return f"{self.marca} - {self.numero_serie}"