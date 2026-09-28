from django.apps import AppConfig


class MatafuegosConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'matafuegos'

    def ready(self):
        import matafuegos.signals  # noqa: registra los signals al iniciar la app
