from rest_framework.permissions import BasePermission

class IsAdminUser(BasePermission):
    """
    Permiso personalizado para permitir acceso solo a usuarios
    con el rol de 'ADMIN'.
    """
    def has_permission(self, request, view):
        # 1. ¿Está logueado? 
        # 2. ¿Es un usuario válido?
        # 3. ¿Su rol es 'ADMIN'?
        return request.user and \
               request.user.is_authenticated and \
               getattr(request.user, 'rol', None) == 'ADMIN'