from rest_framework import serializers
from .models import Cliente

class ClienteSerializer(serializers.ModelSerializer):
    
    # Definimos los campos para permitir que vengan vacíos desde el frontend
    dni = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    apellido = serializers.CharField(required=False, allow_blank=True)
    telefono = serializers.CharField(required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)

    class Meta:
        model = Cliente
        fields = [
            'id', 'nombre', 'apellido', 'dni', 'telefono', 
            'email', 'direccion', 'fecha_alta', 'activo'
        ]
        read_only_fields = ['id', 'fecha_alta', 'activo']

    # ✅ SOLUCIÓN AL ERROR DE DNI DUPLICADO
    def validate_dni(self, value):
        """
        Si el DNI es una cadena vacía "", lo transformamos a None (NULL).
        MySQL permite muchos NULLs, pero solo una cadena vacía única.
        """
        if not value:
            return None
        return value

    # ✅ VALIDACIÓN: TELÉFONO O EMAIL
    def validate(self, data):
        """
        Verifica que 'telefono' o 'email' (o ambos) tengan un valor.
        """
        telefono = data.get('telefono')
        email = data.get('email')

        # Si ambos están vacíos, lanzamos error
        if not telefono and not email:
            raise serializers.ValidationError(
                "Debes ingresar al menos un método de contacto: Teléfono o Email."
            )
            
        return data


class ClientePapeleraSerializer(serializers.ModelSerializer):
    eliminado_por = serializers.SerializerMethodField()

    class Meta:
        model = Cliente
        fields = [
            'id', 'nombre', 'apellido', 'dni', 'telefono',
            'email', 'direccion', 'fecha_alta', 'eliminado_en',
            'activo', 'eliminado_por'
        ]

    def get_eliminado_por(self, obj):
        if obj.modificado_por:
            nombre = f"{obj.modificado_por.nombre} {obj.modificado_por.apellido}".strip()
            return nombre or obj.modificado_por.email
        return "-"