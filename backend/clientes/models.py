from django.db import models
from django.core.validators import RegexValidator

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
    fecha_alta = models.DateTimeField(auto_now_add=True)
    
    activo = models.BooleanField(default=True, db_index=True)

    objects = ActivoManager()
    todos = models.Manager() 

    def __str__(self):
        return f"{self.nombre} {self.apellido}"