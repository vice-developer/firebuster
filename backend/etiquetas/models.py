from django.db import models

class PlantillaEtiqueta(models.Model):
    nombre = models.CharField(max_length=100, default="Diseño Principal")
    activa = models.BooleanField(default=True, help_text="Marcar para usar esta plantilla")
    
    # La imagen que va a subir el Admin
    imagen_fondo = models.ImageField(upload_to='etiquetas/', null=True, blank=True)
    
    # Tamaño de la etiqueta impresa
    ancho_cm = models.FloatField(default=10.0)
    alto_cm = models.FloatField(default=15.0)

    # --- COORDENADAS (X=Horizontal, Y=Vertical) ---
    coord_propietario_x = models.FloatField(default=1.0)
    coord_propietario_y = models.FloatField(default=13.0)
    
    coord_ubicacion_x = models.FloatField(default=1.0)
    coord_ubicacion_y = models.FloatField(default=12.0)
    
    coord_kilos_x = models.FloatField(default=1.0)
    coord_kilos_y = models.FloatField(default=11.0)
    
    coord_fabricacion_x = models.FloatField(default=1.0)
    coord_fabricacion_y = models.FloatField(default=10.0)
    
    coord_serie_x = models.FloatField(default=1.0)
    coord_serie_y = models.FloatField(default=9.0)
    
    coord_marca_x = models.FloatField(default=1.0)
    coord_marca_y = models.FloatField(default=8.0)
    
    coord_tipo_x = models.FloatField(default=1.0)
    coord_tipo_y = models.FloatField(default=7.0)
    
    coord_fecha_ph_x = models.FloatField(default=1.0)
    coord_fecha_ph_y = models.FloatField(default=6.0)
    
    coord_vto_ph_x = models.FloatField(default=1.0)
    coord_vto_ph_y = models.FloatField(default=5.0)
    
    coord_fecha_carga_x = models.FloatField(default=1.0)
    coord_fecha_carga_y = models.FloatField(default=4.0)
    
    coord_vto_carga_x = models.FloatField(default=1.0)
    coord_vto_carga_y = models.FloatField(default=3.0)

    def __str__(self):
        return self.nombre
# Create your models here.
