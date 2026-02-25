from django.db import models
from django.db.models import Q
from datetime import date, timedelta
from clientes.models import Cliente

class MatafuegoQuerySet(models.QuerySet):
    def vencidos(self):
        hoy = date.today()
        limite_carga = hoy - timedelta(days=365) # 1 año
        limite_ph = hoy - timedelta(days=365*5) # 5 años
        
        return self.filter(
            Q(fecha_carga__lt=limite_carga) | 
            Q(fecha_ph__lt=limite_ph)
        )

    def por_vencer(self, dias=60):
        hoy = date.today()
        futuro = hoy + timedelta(days=dias)
        
        # Rangos para "Por Vencer" (Desde HOY hasta HOY+60)
        # Carga: Vence entre hoy y futuro => fecha_carga entre (hoy-1año) y (futuro-1año)
        inicio_rango_carga = hoy - timedelta(days=365)
        fin_rango_carga = futuro - timedelta(days=365)
        
        # PH: Vence entre hoy y futuro => fecha_ph entre (hoy-5años) y (futuro-5años)
        inicio_rango_ph = hoy - timedelta(days=365*5)
        fin_rango_ph = futuro - timedelta(days=365*5)
        
        return self.filter(
            Q(fecha_carga__gte=inicio_rango_carga, fecha_carga__lte=fin_rango_carga) |
            Q(fecha_ph__gte=inicio_rango_ph, fecha_ph__lte=fin_rango_ph)
        ).distinct()

class ActivoManager(models.Manager):
    def get_queryset(self):
        return MatafuegoQuerySet(self.model, using=self._db).filter(activo=True, cliente__activo=True)

    def vencidos(self):
        return self.get_queryset().vencidos()

    def por_vencer(self, dias=60):
        return self.get_queryset().por_vencer(dias)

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