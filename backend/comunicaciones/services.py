import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)

from django.core.mail import EmailMultiAlternatives
from django.utils.html import strip_tags

class EmailService:
    @staticmethod
    def enviar(destinatario, asunto, mensaje):
        """
        Envía un correo electrónico usando la configuración SMTP de Django con formato HTML profesional.
        """
        try:
            # Creamos un diseño HTML corporativo para Firebuster
            html_content = f"""
            <html>
                <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                        <div style="background-color: #e53935; color: white; padding: 20px; text-align: center;">
                            <h2 style="margin: 0; font-size: 24px;">🔥 FIREBUSTER</h2>
                        </div>
                        <div style="padding: 30px; color: #333333; line-height: 1.6; font-size: 16px;">
                            <p>{mensaje.replace(chr(10), '<br>')}</p>
                        </div>
                        <div style="background-color: #f9f9f9; padding: 15px; text-align: center; color: #888888; font-size: 12px; border-top: 1px solid #eeeeee;">
                            <p>Este es un mensaje automático de tu taller de confianza.</p>
                            <p>Av. San Martín 1234, CABA - Tel: 0800-FUEGO</p>
                        </div>
                    </div>
                </body>
            </html>
            """
            
            # Django requiere una versión de texto plano por si el gestor de correo no soporta HTML
            text_content = strip_tags(html_content)
            
            msg = EmailMultiAlternatives(
                subject=asunto,
                body=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[destinatario]
            )
            msg.attach_alternative(html_content, "text/html")
            msg.send(fail_silently=False)
            
            return True, "Enviado correctamente"
        except Exception as e:
            logger.error(f"Error enviando email a {destinatario}: {str(e)}")
            return False, str(e)

import requests

class WhatsAppService:
    @staticmethod
    def enviar(numero, mensaje):
        """
        Envía un mensaje de WhatsApp comunicándose con el microservicio local de Node.js.
        """
        try:
            url = "http://localhost:3000/send"
            data = {"phone": numero, "message": mensaje}
            
            # Timeout corto de 5 segundos para no colgar Django si Node está apagado
            response = requests.post(url, json=data, timeout=5)
            
            if response.status_code == 200:
                logger.info(f"WHATSAPP ENVIADO a {numero}: {mensaje}")
                return True, "Enviado correctamente (Node API)"
            else:
                error_data = response.json()
                error_msg = error_data.get('error', 'Error desconocido en Node API')
                logger.error(f"Error Node API enviando WhatsApp a {numero}: {error_msg}")
                return False, f"Error del servidor WhatsApp: {error_msg}"
                
        except requests.exceptions.ConnectionError:
            error_msg = "El microservicio de WhatsApp (Node.js) no está en ejecución."
            logger.error(f"Error de conexión: {error_msg}")
            return False, error_msg
        except requests.exceptions.Timeout:
            error_msg = "El microservicio de WhatsApp tardó demasiado en responder."
            logger.error(error_msg)
            return False, error_msg
        except Exception as e:
            logger.error(f"Error inesperado enviando WhatsApp a {numero}: {str(e)}")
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
