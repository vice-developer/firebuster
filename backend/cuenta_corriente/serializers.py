from rest_framework import serializers
from .models import Movimiento

class MovimientoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movimiento
        fields = [
            'id', 'cliente', 'fecha', 'concepto', 
            'ingresos', 'egresos', 'monto_total'
        ]
        read_only_fields = ['id']
