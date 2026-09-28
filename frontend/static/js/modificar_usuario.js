document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/";
        return;
    }

    // Cargar datos actuales del usuario
    fetch('http://' + window.location.hostname + ':8000/api/usuarios/me/', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
        .then(response => {
            if (!response.ok) throw new Error("No autenticado");
            return response.json();
        })
        .then(data => {
            document.getElementById("nombre").value = data.nombre || "";
            document.getElementById("apellido").value = data.apellido || "";
            document.getElementById("email").value = data.email || "";
        })
        .catch(error => {
            console.error("Error al cargar datos del usuario:", error);
            alert("Tu sesión ha expirado.");
            localStorage.removeItem("accessToken");
            window.location.href = "/";
        });

    // Manejar envío del formulario
    document.getElementById("form-modificar-usuario").addEventListener("submit", function (e) {
        e.preventDefault();

        const nombre = document.getElementById("nombre").value;
        const apellido = document.getElementById("apellido").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        // Solo enviar password si el usuario escribió algo
        const payload = {
            nombre: nombre,
            apellido: apellido,
            email: email
        };

        if (password) {
            payload.password = password;
        }

        fetch('http://' + window.location.hostname + ':8000/api/usuarios/me/modificar/', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        })
            .then(response => {
                if (response.ok) {
                    alert("Datos actualizados correctamente.");
                    window.location.href = "/dashboard/";
                } else {
                    return response.json().then(err => {
                        throw new Error(err.detail || "Error al actualizar los datos");
                    });
                }
            })
            .catch(error => {
                console.error("Error en la actualización:", error);
                alert(error.message);
            });
    });

    const btnCancelar = document.getElementById("btn-cancelar");
    if (btnCancelar) {
        btnCancelar.addEventListener("click", function () {
            window.location.href = "/dashboard/";
        });
    }
});
