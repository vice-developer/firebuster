import os
import subprocess
import sys

def create_admin_user():
    """
    Script to create an admin user for the Firebuster backend.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    backend_manage = os.path.join(base_dir, 'backend', 'manage.py')

    print(" Iniciando creación de usuario administrador...")
    
    email = input("Ingrese el email del administrador: ")
    password = input("Ingrese la contraseña del administrador: ")
    nombre = input("Ingrese el nombre del administrador (opcional, por defecto 'Admin'): ") or "Admin"
    apellido = input("Ingrese el apellido del administrador (opcional, por defecto 'System'): ") or "System"

    command = f'python "{backend_manage}" iniciar_sistema --email "{email}" --password "{password}" --nombre "{nombre}" --apellido "{apellido}" --force'

    try:
        print(f" Ejecutando comando de creación...")
        result = subprocess.run(command, shell=True, capture_output=True, text=True)
        
        if result.returncode == 0:
            print(" ¡Usuario administrador creado exitosamente!")
            print(result.stdout)
        else:
            print(" Error al crear el usuario administrador.")
            print(result.stderr)

    except Exception as e:
        print(f" Error inesperado: {e}")

    input("Presiona Enter para salir...")

if __name__ == "__main__":
    create_admin_user()
