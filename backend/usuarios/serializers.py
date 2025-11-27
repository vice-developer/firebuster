from rest_framework import serializers
from django.contrib.auth.hashers import make_password, check_password
from .models import Usuario
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

class UsuarioSerializer(serializers.ModelSerializer):
    # Campo de contraseña solo escritura
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = Usuario
        fields = [
            'id', 'nombre', 'apellido', 'email',
            'rol',       # ✅ AÑADIDO: Para poder asignar roles al crear
            'password', 
            'creado', 'actualizado'
            # ❌ ELIMINADO: 'token' (ya no existe en el modelo)
        ]
        read_only_fields = ['id', 'creado', 'actualizado']

    def create(self, validated_data):
        password = validated_data.pop('password')
        validated_data['password_hash'] = make_password(password)
        return Usuario.objects.create(**validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        if password:
            instance.password_hash = make_password(password)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        instance.save()
        return instance


class UsuarioTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = "email"

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        try:
            usuario = Usuario.objects.get(email=email)
        except Usuario.DoesNotExist:
            raise serializers.ValidationError("Credenciales inválidas")

        if not check_password(password, usuario.password_hash):
            raise serializers.ValidationError("Credenciales inválidas")

        refresh = RefreshToken.for_user(usuario)

        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "usuario": {
                "id": usuario.id,
                "nombre": usuario.nombre,
                "email": usuario.email,
                "rol": usuario.rol, # ✅ ¡ESTO ERA LO QUE FALTABA!
            }
        }