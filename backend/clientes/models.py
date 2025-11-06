from django.db import models

# ✅ 1. ESTA ES LA "MAGIA"
# Este manager reemplaza al ".objects.all()" por defecto.
class ActivoManager(models.Manager):
    def get_queryset(self):
        # Le decimos que SIEMPRE filtre y solo trabaje con los activos.
        return super().get_queryset().filter(activo=True)

class Cliente(models.Model):
    # ... (tus campos nombre, apellido, etc. van aquí) ...
    nombre = models.CharField(max_length=100)
    apellido = models.CharField(max_length=100, blank=True)
    dni = models.CharField(max_length=20, unique=True, null=True, blank=True)
    telefono = models.CharField(max_length=50, blank=True)
    email = models.EmailField(max_length=100, blank=True)
    direccion = models.CharField(max_length=255, blank=True)
    fecha_alta = models.DateTimeField(auto_now_add=True)
    
    # ✅ 2. AÑADIMOS EL CAMPO "ACTIVO"
    # db_index=True hace que las búsquedas por este campo sean más rápidas.
    activo = models.BooleanField(default=True, db_index=True)

    # ✅ 3. ASIGNAMOS LOS MANAGERS
    objects = ActivoManager() # El manager que filtra (el que usará la API)
    todos = models.Manager()  # Un manager secundario para ver TODOS (para el admin)

    def __str__(self):
        return f"{self.nombre} {self.apellido}"