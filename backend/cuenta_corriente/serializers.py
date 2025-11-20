from rest_framework import serializers
from .models import Movimiento
from django.utils import timezone
from datetime import timedelta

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
    
    def validate_fecha(self, value):
            hoy = timezone.now().date()
            
            # ✅ 2. Definir el límite (Hoy + 7 días)
            fecha_limite = hoy + timedelta(days=7) 

            # ✅ 3. Comparar
            if value > fecha_limite:
                raise serializers.ValidationError(
                    f"No puedes cargar movimientos más allá de una semana en el futuro (Límite: {fecha_limite})."
                )
            return value