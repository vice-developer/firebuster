from rest_framework import serializers
from .models import Matafuego

class MatafuegoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Matafuego
        fields = [
            'id_matafuego', 'cliente', 'marca', 'numero_serie', 'fecha_fabricacion',
            'kilos', 'tipo', 'fecha_carga', 'fecha_ph', 'ubicacion', 'observaciones',
            'creado', 'actualizado'
        ]
        read_only_fields = ['id_matafuego', 'creado', 'actualizado']
