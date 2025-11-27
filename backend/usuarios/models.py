from django.db import models
from django.contrib.auth.models import BaseUserManager
from django.contrib.auth.hashers import check_password, make_password

# ✅ 1. EL MANAGER (CEREBRO)
class UsuarioManager(BaseUserManager):
    def create_user(self, email, nombre, password=None):
        if not email:
            raise ValueError('El usuario debe tener un email')
        
        email = self.normalize_email(email)
        user = self.model(email=email, nombre=nombre)
        
        # Usamos tu campo password_hash
        user.password_hash = make_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, nombre, password=None):
        user = self.create_user(email, nombre, password=password)
        user.rol = 'ADMIN'
        user.save(using=self._db)
        return user
    
    # ✅ ESTE ES EL MÉTODO QUE TE FALTABA O NO ESTABA CONECTADO
    def get_by_natural_key(self, email):
        return self.get(email=email)


# ✅ 2. EL MODELO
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

    # --- CONFIGURACIÓN PARA DJANGO AUTH ---
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['nombre']

    # ✅ 3. CONEXIÓN CRÍTICA (Asegúrate de que esta línea esté así)
    objects = UsuarioManager()

    # --- MÉTODOS DE COMPATIBILIDAD ---
    @property
    def password(self):
        return self.password_hash

    @password.setter
    def password(self, val):
        self.password_hash = make_password(val)

    def check_password(self, raw_password):
        return check_password(raw_password, self.password_hash)

    def set_password(self, raw_password):
        self.password_hash = make_password(raw_password)

    def has_perm(self, perm, obj=None):
        return self.rol == 'ADMIN'

    def has_module_perms(self, app_label):
        return self.rol == 'ADMIN'

    @property
    def is_staff(self):
        return self.rol == 'ADMIN'

    @property
    def is_active(self):
        return True 

    @property
    def is_anonymous(self):
        return False

    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return f"{self.nombre} ({self.email})"