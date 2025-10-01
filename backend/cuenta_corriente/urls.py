from rest_framework import routers
from .views import MovimientoViewSet

router = routers.DefaultRouter()
router.register(r'movimientos', MovimientoViewSet)

urlpatterns = router.urls
