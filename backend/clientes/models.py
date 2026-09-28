from django.db import models
from django.core.validators import RegexValidator
from usuarios.models import Usuario

class ActivoManager(models.Manager):
    def get_queryset(self):
        return super().get_queryset().filter(activo=True)

class Cliente(models.Model):
    
    # Validación para que el nombre no tenga números
    validador_solo_letras = RegexValidator(
        regex=r'^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]*$',
        message='El nombre solo puede contener letras y espacios.'
    )

    nombre = models.CharField(
        max_length=100,
        validators=[validador_solo_letras] # Nombre obligatorio y sin números
    )
    
    # Apellido opcional (blank=True)
    apellido = models.CharField(max_length=100, blank=True, default="")
    
    # DNI opcional pero Único (null=True permite guardar como NULL)
    dni = models.CharField(max_length=20, unique=True, null=True, blank=True)
    
    telefono = models.CharField(max_length=50, blank=True)
    email = models.EmailField(max_length=100, blank=True)
    direccion = models.CharField(max_length=255, blank=True)
    
    # Auditoría
    fecha_alta = models.DateTimeField(auto_now_add=True)
    modificado_en = models.DateTimeField(auto_now=True)
    creado_por = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True, related_name="clientes_creados")
    modificado_por = models.ForeignKey(Usuario, on_delete=models.SET_NULL, null=True, blank=True, related_name="clientes_modificados")
    
    activo = models.BooleanField(default=True, db_index=True)
    eliminado_en = models.DateTimeField(null=True, blank=True)
    # Permite desactivar avisos automáticos para un cliente en particular
    notificaciones_activas = models.BooleanField(default=True)

    objects = ActivoManager()
    todos = models.Manager() 

    def __str__(self):
        return f"{self.nombre} {self.apellido}"