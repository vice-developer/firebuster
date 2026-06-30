from rest_framework import serializers
from .models import PlantillaEtiqueta

class PlantillaEtiquetaSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlantillaEtiqueta
        fields = '__all__'