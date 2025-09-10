from rest_framework import serializers  # Importa los serializers de DRF
from django.contrib.auth.hashers import make_password  # Para hashear contraseñas
from .models import Usuario  # Importa tu modelo Usuario


class UsuarioSerializer(serializers.ModelSerializer):
    # Campo de contraseña: solo se usa para entrada (nunca se devuelve en JSON)
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = Usuario
        fields = [
            'id',
            'nombre',
            'apellido',
            'email',
            'password',      # solo entrada
            'token',         # se devuelve en respuesta
            'creado',
            'actualizado'
        ]
        read_only_fields = ['id', 'token', 'creado', 'actualizado']
        # Estos campos no pueden modificarse manualmente

    def create(self, validated_data):
        """
        Sobrescribe el método create para que la contraseña
        se guarde como hash en lugar de texto plano.
        """
        password = validated_data.pop('password')
        validated_data['password_hash'] = make_password(password)
        return Usuario.objects.create(**validated_data)

    def update(self, instance, validated_data):
        """
        Sobrescribe el método update para que, si se recibe
        una nueva contraseña, también se guarde hasheada.
        """
        password = validated_data.pop('password', None)
        if password:
            instance.password_hash = make_password(password)

        # Actualizar el resto de los campos
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()
        return instance
