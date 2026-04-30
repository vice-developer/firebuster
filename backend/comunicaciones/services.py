import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)

class EmailService:
    @staticmethod
    def enviar(destinatario, asunto, mensaje):
        """
        Envía un correo electrónico usando la configuración SMTP de Django.
        """
        try:
            send_mail(
                subject=asunto,
                message=mensaje,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[destinatario],
                fail_silently=False,
            )
            return True, "Enviado correctamente"
        except Exception as e:
            logger.error(f"Error enviando email a {destinatario}: {str(e)}")
            return False, str(e)

class WhatsAppService:
    @staticmethod
    def enviar(numero, mensaje):
        """
        Envía un mensaje de WhatsApp.
        Por ahora es un placeholder que simula el envío.
        Aquí se integraría Twilio o Meta Cloud API.
        """
        try:
            # TODO: Integrar API real (Twilio/Meta)
            # Simulación de envío exitoso
            logger.info(f"SIMULACIÓN WHATSAPP a {numero}: {mensaje}")
            return True, "Simulación: Enviado correctamente"
        except Exception as e:
            logger.error(f"Error enviando WhatsApp a {numero}: {str(e)}")
            return False, str(e)

# =========================================================
#  OPCIÓN C: Placeholders para Futura Integración
# =========================================================

class TwilioService:
    @staticmethod
    def enviar(numero, mensaje):
        """
        Placeholder para integración con Twilio.
        Requiere: pip install twilio
        """
        # from twilio.rest import Client
        # account_sid = settings.TWILIO_ACCOUNT_SID
        # auth_token = settings.TWILIO_AUTH_TOKEN
        # client = Client(account_sid, auth_token)
        # message = client.messages.create(
        #     body=mensaje,
        #     from_=settings.TWILIO_PHONE_NUMBER,
        #     to=numero
        # )
        # return True, message.sid
        return False, "Twilio no configurado aún."

class MetaCloudService:
    @staticmethod
    def enviar(numero, mensaje):
        """
        Placeholder para integración con WhatsApp Business Cloud API (Meta).
        Requiere: requests
        """
        # url = f"https://graph.facebook.com/v17.0/{settings.WHATSAPP_PHONE_ID}/messages"
        # headers = {
        #     "Authorization": f"Bearer {settings.WHATSAPP_TOKEN}",
        #     "Content-Type": "application/json"
        # }
        # data = { "messaging_product": "whatsapp", "to": numero, "text": {"body": mensaje} }
        # response = requests.post(url, headers=headers, json=data)
        # return response.status_code == 200, response.json()
        return False, "Meta Cloud API no configurada aún."

class NotificacionService:
    @staticmethod
    def enviar_notificacion(cliente, canal, asunto, mensaje):
        """
        Orquestador que decide qué servicio usar.
        """
        if canal == 'email':
            if not cliente.email:
                return False, "El cliente no tiene email registrado"
            return EmailService.enviar(cliente.email, asunto, mensaje)
        
        elif canal == 'whatsapp':
            if not cliente.telefono:
                return False, "El cliente no tiene teléfono registrado"
            return WhatsAppService.enviar(cliente.telefono, mensaje)
        
        else:
            return False, f"Canal '{canal}' no soportado"
