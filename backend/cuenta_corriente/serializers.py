from rest_framework import serializers
from .models import Movimiento

class MovimientoSerializer(serializers.ModelSerializer):
    categoria = serializers.CharField(max_length=50, required=False, allow_blank=True)

    class Meta:
        model = Movimiento
        fields = [
            'id', 'fecha', 'tipo', 'categoria', 
            'descripcion', 'monto',
            'creado_en', 'modificado_en', 'creado_por', 'modificado_por', 'activo'
        ]
        # Hacemos que los campos de auditoría sean de solo lectura
        read_only_fields = [
            'id', 'creado_en', 'modificado_en', 
            'creado_por', 'modificado_por', 'activo'
        ]

    def validate(self, data):
        if data.get('monto') < 0:
            raise serializers.ValidationError("El monto no puede ser negativo.")
        if not data.get('categoria'):
            data['categoria'] = 'Otro'
        return data