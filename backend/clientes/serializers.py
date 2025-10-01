from rest_framework import serializers
from .models import Cliente

class ClienteSerializer(serializers.ModelSerializer):
    telefono = serializers.RegexField(
        regex=r'^\d+$',
        required=False,
        allow_blank=True,
        error_messages={"invalid": "El teléfono debe contener solo números"}
    )

    class Meta:
        model = Cliente
        fields = ['id', 'nombre', 'apellido', 'dni', 'telefono', 'email', 'direccion', 'fecha_alta']
        read_only_fields = ['id', 'fecha_alta']