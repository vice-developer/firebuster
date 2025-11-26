from django.db import models

class Usuario(models.Model):
    
    class Rol(models.TextChoices):
        ADMIN = 'ADMIN', 'Administrador'
        OPERADOR = 'OPERADOR', 'Operador'

    rol = models.CharField(
        max_length=10,
        choices=Rol.choices,
        default=Rol.OPERADOR,
    )

    nombre = models.CharField(max_length=100)
    apellido = models.CharField(max_length=100, blank=True)
    email = models.EmailField(unique=True)
    password_hash = models.CharField(max_length=128)
    
    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)

    # --- CAMPOS REQUERIDOS POR DJANGO ---
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['nombre']

    # ✅ 1. AÑADIR ESTA PROPIEDAD
    @property
    def is_active(self):
        return True # Por ahora, todos los usuarios están activos siempre

    @property
    def is_anonymous(self):
        return False

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return f"{self.nombre} ({self.email})"