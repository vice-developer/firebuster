import subprocess
import time
import webbrowser
import os
import sys

def run_firebuster():
    """
    Script para ejecutar el backend y el frontend de Firebuster en Windows.
    Abre dos ventanas de terminal separadas y luego abre el navegador.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    backend_manage = os.path.join(base_dir, 'backend', 'manage.py')
    frontend_manage = os.path.join(base_dir, 'frontend', 'manage.py')
    whatsapp_api_dir = os.path.join(base_dir, 'whatsapp-api')

    print("[*] Iniciando Firebuster...")

    # Comando para el Backend (Puerto 8000, 0.0.0.0 permite conexiones externas)
    # Usamos 'start' de Windows para abrir una nueva ventana
    # /k mantiene la ventana abierta si hay error
    backend_cmd = f'start "Firebuster Backend" cmd /k "python {backend_manage} runserver 0.0.0.0:8000"'
    
    # Comando para el Frontend (Puerto 8001)
    frontend_cmd = f'start "Firebuster Frontend" cmd /k "python {frontend_manage} runserver 0.0.0.0:8001"'

    # Comando para el API de WhatsApp (Node.js, Puerto 3000)
    whatsapp_cmd = f'start "WhatsApp API (MIRA EL QR AQUI)" cmd /k "cd /d {whatsapp_api_dir} && node server.js"'

    try:
        print("[*] Levantando Backend en puerto 8000...")
        subprocess.Popen(backend_cmd, shell=True)
        
        print("[*] Levantando Frontend en puerto 8001...")
        subprocess.Popen(frontend_cmd, shell=True)

        print("[*] Levantando WhatsApp API (Node.js)...")
        subprocess.Popen(whatsapp_cmd, shell=True)

        print("[*] Esperando a que los servidores inicien...")
        time.sleep(5) # Esperar un poco para asegurar que los servidores estén listos

        url = "http://127.0.0.1:8001"
        print(f"[*] Abriendo navegador en {url}...")
        webbrowser.open(url)

        print("[OK] Todo listo. Cierra las ventanas de terminal para detener los servidores.")

    except Exception as e:
        print(f"[X] Error al iniciar: {e}")
        input("Presiona Enter para salir...")

if __name__ == "__main__":
    run_firebuster()
