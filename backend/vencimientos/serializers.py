from rest_framework import serializers
from .models import Estados, Vencimientos

# ===========================
# Serializador para Estados
# ===========================
class EstadosSerializer(serializers.ModelSerializer):
    class Meta:
        model = Estados
        fields = "__all__"  # incluye id y nombre


# ===========================
# Serializador para Vencimientos
# ===========================
class VencimientosSerializer(serializers.ModelSerializer):
    # Mostrar el nombre de los estados en GET
    estado_carga_nombre = serializers.CharField(
        source="estado_carga.nombre", read_only=True
    )
    estado_ph_nombre = serializers.CharField(
        source="estado_ph.nombre", read_only=True
    )

    class Meta:
        model = Vencimientos
        fields = [
            "id",
            "id_matafuego",
            "id_cliente",
            "vto_carga",
            "estado_carga",
            "estado_ph",
            "estado_carga_nombre",
            "estado_ph_nombre",
        ]

    # Validación opcional para asegurar que los estados existen
    def validate_estado_carga(self, value):
        if value is None:
            raise serializers.ValidationError("El estado de carga es obligatorio")
        return value

    def validate_estado_ph(self, value):
        if value is None:
            raise serializers.ValidationError("El estado de pH es obligatorio")
        return value
