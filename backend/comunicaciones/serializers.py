from rest_framework import serializers
from .models import Comunicacion

class ComunicacionSerializer(serializers.ModelSerializer):
    cliente_nombre = serializers.CharField(source='cliente.__str__', read_only=True)
    cliente_email = serializers.CharField(source='cliente.email', read_only=True)
    cliente_telefono = serializers.CharField(source='cliente.telefono', read_only=True)

    class Meta:
        model = Comunicacion
        fields = [
            'id',
            'cliente',
            'cliente_nombre',
            'cliente_email',
            'cliente_telefono',
            'canal',
            'asunto',
            'mensaje',
            'fecha_envio',
            'fue_enviado'
        ]
        read_only_fields = ['id', 'fecha_envio', 'cliente_nombre', 'cliente_email', 'cliente_telefono']
