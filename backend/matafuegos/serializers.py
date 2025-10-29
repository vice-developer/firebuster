from rest_framework import serializers
from .models import Matafuego
from dateutil.relativedelta import relativedelta

class MatafuegoSerializer(serializers.ModelSerializer):
    # Campo de solo lectura para MOSTRAR el nombre del cliente
    cliente_nombre = serializers.CharField(source='cliente.__str__', read_only=True)
    
    # Campos calculados para los vencimientos
    vto_carga = serializers.SerializerMethodField()
    vto_ph = serializers.SerializerMethodField()

    class Meta:
        model = Matafuego
        fields = [
            'id_matafuego', 
            'cliente',          # Para CREAR (espera un ID de cliente)
            'cliente_nombre',   # Para MOSTRAR (devuelve un string)
            'marca', 
            'numero_serie', 
            'fecha_fabricacion',
            'kilos', 
            'tipo', 
            'fecha_carga', 
            'vto_carga',        # Campo calculado
            'fecha_ph', 
            'vto_ph',           # Campo calculado
            'ubicacion', 
            'observaciones',
            'creado', 
            'actualizado'
        ]
        # 'cliente' es de escritura (al hacer POST)
        # Los otros son de solo lectura (al hacer GET)
        read_only_fields = [
            'id_matafuego', 'cliente_nombre', 'vto_carga', 
            'vto_ph', 'creado', 'actualizado'
        ]

    def get_vto_carga(self, obj):
        """ Calcula 1 año después de la fecha de carga. """
        if obj.fecha_carga:
            return obj.fecha_carga + relativedelta(years=1)
        return None

    def get_vto_ph(self, obj):
        """ Calcula 5 años después de la fecha de PH. """
        if obj.fecha_ph:
            return obj.fecha_ph + relativedelta(years=5)
        return None