document.addEventListener('DOMContentLoaded', () => {
    
    // 1. SEGURIDAD: Verificar Token y Rol
    const token = localStorage.getItem("accessToken");
    const usuarioData = JSON.parse(localStorage.getItem('usuario') || '{}');

    if (!token) {
        window.location.href = "/login/";
        return;
    }

    // Si no es Admin, lo sacamos (Seguridad Frontend)
    if (usuarioData.rol !== 'ADMIN') {
        alert("Acceso denegado. Solo administradores.");
        window.location.href = "/clientes/";
        return;
    }

    // 2. Lógica del Formulario
    const form = document.getElementById('form-crear-usuario');
    const btnCancelar = document.getElementById('btn-cancelar');

    if (btnCancelar) {
        btnCancelar.addEventListener('click', () => {
            window.history.back(); // Volver atrás
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch("http://" + window.location.hostname + ":8000/api/usuarios/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}` // 🔐 Enviar Token de Admin
                    },
                    body: JSON.stringify(data),
                });

                if (response.ok) {
                    alert("✅ Usuario creado correctamente.");
                    form.reset();
                } else {
                    const errorData = await response.json();
                    let msg = "Error al crear usuario.";
                    if (errorData.email) msg += " El email ya existe.";
                    alert(msg);
                }
            } catch (error) {
                console.error(error);
                alert("Error de conexión.");
            }
        });
    }
});