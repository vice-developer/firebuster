from django.db import models
from django.utils import timezone
# IMPORTANTE: Necesitamos el modelo Usuario para saber QUIÉN hizo el cambio.
# Asegúrate de que tu app de usuarios se llame 'usuarios'.
from usuarios.models import Usuario

# --- El Manager para el Borrado Lógico ---
class ActivoManager(models.Manager):
    def get_queryset(self):
        # Sobrescribe .all() para que solo muestre los activos
        return super().get_queryset().filter(activo=True)

class Movimiento(models.Model):
    
    TIPO_OPCIONES = [
        ('ingreso', 'Ingreso'),
        ('gasto', 'Gasto'),
    ]
    
    fecha = models.DateField(default=timezone.now)
    tipo = models.CharField(max_length=10, choices=TIPO_OPCIONES)
    categoria = models.CharField(max_length=50)
    descripcion = models.CharField(max_length=255)
    monto = models.DecimalField(max_digits=10, decimal_places=2)

    # --- CAMPOS DE AUDITORÍA (QUIÉN Y CUÁNDO) ---
    creado_en = models.DateTimeField(auto_now_add=True) # Se setea al crear
    modificado_en = models.DateTimeField(auto_now=True)  # Se setea al guardar
    
    # on_delete=models.SET_NULL significa que si borras un Usuario, 
    # el movimiento no se borra, solo queda "huérfano".
    creado_por = models.ForeignKey(
        Usuario, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name="movimientos_creados"
    )
    modificado_por = models.ForeignKey(
        Usuario, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True, 
        related_name="movimientos_modificados"
    )

    # --- CAMPO DE BORRADO LÓGICO ---
    activo = models.BooleanField(default=True, db_index=True)

    # --- MANAGERS ---
    objects = ActivoManager() # El que usará la API (solo ve activos)
    todos = models.Manager()  # El que usaremos nosotros para ver todo

    def __str__(self):
        estado = "ACTIVO" if self.activo else "BORRADO"
        return f"[{self.fecha}] {self.descripcion}: ${self.monto} ({estado})"