from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model

class Command(BaseCommand):
    help = 'Inicializa el sistema creando el primer usuario administrador si no existen usuarios.'

    def add_arguments(self, parser):
        parser.add_argument('--email', type=str, help='Email del administrador')
        parser.add_argument('--password', type=str, help='Contraseña del administrador')
        parser.add_argument('--nombre', type=str, default='Admin', help='Nombre del administrador')
        parser.add_argument('--apellido', type=str, default='System', help='Apellido del administrador')
        parser.add_argument('--force', action='store_true', help='Forzar creación aunque existan usuarios')

    def handle(self, *args, **options):
        User = get_user_model()
        email = options['email']
        password = options['password']
        nombre = options['nombre']
        apellido = options['apellido']
        force = options['force']

        if not email or not password:
            # Modo interactivo si faltan argumentos
            self.stdout.write(self.style.WARNING('Faltan argumentos. Iniciando modo interactivo...'))
            if not email:
                email = input("Email del Admin: ")
            if not password:
                import getpass
                password = getpass.getpass("Contraseña del Admin: ")

        if User.objects.count() > 0 and not force:
            self.stdout.write(self.style.ERROR('ERROR: Ya existen usuarios en el sistema. Usa --force para ignorar.'))
            return

        if User.objects.filter(email=email).exists():
             self.stdout.write(self.style.ERROR(f'ERROR: El usuario {email} ya existe.'))
             return

        try:
            User.objects.create_superuser(
                email=email,
                password=password,
                nombre=nombre,
                # apellido is not required by create_superuser, skip or add to model
            )
            # Update the user with the apellido if it was provided
            user = User.objects.get(email=email)
            if apellido:
                user.apellido = apellido
                user.save()
            self.stdout.write(self.style.SUCCESS(f'[OK] Sistema inicializado correctamente. Admin: {email}'))
        except Exception as e:
            raise CommandError(f'Error creando usuario: {e}')
