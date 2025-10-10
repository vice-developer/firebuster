from rest_framework import serializers
from .models import Estado, Vencimiento


class EstadoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Estado
        fields = ['id', 'nombre']


class VencimientoSerializer(serializers.ModelSerializer):
    estado_carga_nombre = serializers.CharField(source='estado_carga.nombre', read_only=True)
    estado_ph_nombre = serializers.CharField(source='estado_ph.nombre', read_only=True)

    class Meta:
        model = Vencimiento
        fields = [
            'id',
            'id_matafuego',
            'id_cliente',
            'vto_carga',
            'vto_ph',
            'estado_carga',
            'estado_ph',
            'estado_carga_nombre',
            'estado_ph_nombre',
        ]
        read_only_fields = ['id', 'estado_carga_nombre', 'estado_ph_nombre']
