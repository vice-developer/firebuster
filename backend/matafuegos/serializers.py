from rest_framework import serializers
from .models import Matafuego
from dateutil.relativedelta import relativedelta
from datetime import date # ✅ Importar date para validar el año actual

class MatafuegoSerializer(serializers.ModelSerializer):
    cliente_nombre = serializers.CharField(source='cliente.__str__', read_only=True)
    
    marca = serializers.CharField(required=False, allow_blank=True)
    numero_serie = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    tipo = serializers.CharField(required=False, allow_blank=True)
    kilos = serializers.DecimalField(max_digits=5, decimal_places=2, required=False, allow_null=True)
    fecha_fabricacion = serializers.IntegerField(required=False, allow_null=True)

    vto_carga = serializers.SerializerMethodField()
    vto_ph = serializers.SerializerMethodField()

    class Meta:
        model = Matafuego
        fields = [
            'id_matafuego', 'cliente', 'cliente_nombre', 
            'marca', 'numero_serie', 'fecha_fabricacion',
            'kilos', 'tipo', 'fecha_carga', 'vto_carga',
            'fecha_ph', 'vto_ph', 'ubicacion', 'observaciones',
            'prestamo', 'entregado', 'estado_pago',
            'creado', 'actualizado', 'activo'
        ]
        read_only_fields = [
            'id_matafuego', 'cliente_nombre', 'vto_carga', 
            'vto_ph', 'creado', 'actualizado', 'activo'
        ]
        # Deshabilitamos los validadores automáticos para evitar el bug de DRF con unique_together y NULL
        validators = []

    def validate_numero_serie(self, value):
        if not value:
            return None
        return value

    # ✅ VALIDACIÓN DE KILOS (No negativos)
    def validate_kilos(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError("Los kilos no pueden ser negativos.")
        return value

    # ✅ VALIDACIÓN DE AÑO DE FABRICACIÓN (Lógica y no negativo)
    def validate_fecha_fabricacion(self, value):
        if value is not None:
            anio_actual = date.today().year
            if value < 1900:
                raise serializers.ValidationError("El año de fabricación no es válido (muy antiguo).")
            if value > anio_actual + 1: # Permitimos hasta un año en el futuro por margen de error
                raise serializers.ValidationError(f"El año no puede ser mayor a {anio_actual + 1}.")
        return value

    def validate(self, data):
        # Si es un PATCH (actualización parcial), el campo puede no venir en 'data'.
        # En ese caso, tomamos el valor actual del objeto guardado (self.instance).
        marca = data.get('marca', getattr(self.instance, 'marca', None))
        numero = data.get('numero_serie', getattr(self.instance, 'numero_serie', None))
        cliente = data.get('cliente', getattr(self.instance, 'cliente', None))

        if not marca and not numero:
            raise serializers.ValidationError(
                "Debes ingresar al menos un dato identificatorio: Marca o Número de Serie."
            )
            
        # Validación Manual de unique_together (ignorando NULLs/vacíos)
        if numero and str(numero).strip().lower() != 'none':
            qs = Matafuego.objects.filter(cliente=cliente, numero_serie=numero)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"non_field_errors": [f"Este cliente ya tiene un matafuego registrado con este número de serie. (Valor recibido: '{numero}', Tipo: {type(numero).__name__})"]}
                )

        return data

    def get_vto_carga(self, obj):
        if obj.fecha_carga:
            return obj.fecha_carga + relativedelta(years=1)
        return None

    def get_vto_ph(self, obj):
        if obj.fecha_ph:
            return obj.fecha_ph + relativedelta(years=5)
        return None


class MatafuegoPapeleraSerializer(serializers.ModelSerializer):
    cliente_id = serializers.IntegerField(source='cliente.id', read_only=True)
    cliente_nombre = serializers.CharField(source='cliente.__str__', read_only=True)
    cliente_activo = serializers.BooleanField(source='cliente.activo', read_only=True)
    eliminado_por = serializers.SerializerMethodField()

    class Meta:
        model = Matafuego
        fields = [
            'id_matafuego', 'cliente_id', 'cliente_nombre', 'cliente_activo',
            'marca', 'numero_serie', 'tipo', 'kilos', 'fecha_fabricacion',
            'fecha_carga', 'fecha_ph', 'eliminado_en', 'eliminado_por'
        ]

    def get_eliminado_por(self, obj):
        if obj.modificado_por:
            nombre = f"{obj.modificado_por.nombre} {obj.modificado_por.apellido}".strip()
            return nombre or obj.modificado_por.email
        return "-"