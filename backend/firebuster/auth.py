# firebuster/auth.py
from rest_framework.authentication import BaseAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.exceptions import AuthenticationFailed

class TokenRequiredAuthentication(BaseAuthentication):
    def authenticate(self, request):
        jwt = JWTAuthentication()
        try:
            return jwt.authenticate(request)
        except Exception:
            raise AuthenticationFailed("Token inválido o ausente")
