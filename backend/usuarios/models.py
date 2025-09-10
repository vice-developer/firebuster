from django.db import models
import secrets


class Usuario(models.Model):
    nombre = models.CharField(max_length=100)
    apellido = models.CharField(max_length=100, blank=True)
    email = models.EmailField(unique=True)
    
    # Guardamos la contraseña hasheada (nunca en texto plano)
    password_hash = models.CharField(max_length=128)

    # Token único generado automáticamente
    token = models.CharField(max_length=40, unique=True, editable=False)

    # Timestamps automáticos
    creado = models.DateTimeField(auto_now_add=True)
    actualizado = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        """Genera un token automático si no existe al guardar"""
        if not self.token:
            self.token = secrets.token_hex(20)  # 40 caracteres hexadecimales
        super().save(*args, **kwargs)

    def __str__(self):
        """Cómo se muestra el usuario en admin/console"""
        return f"{self.nombre} ({self.email})"
