document.addEventListener("DOMContentLoaded", function () {
    
    // ===============================
    // Referencias del DOM
    // ===============================
    const searchInput = document.getElementById("search");
    const tableBody = document.querySelector("#tablaMatafuegos tbody");
    const rows = tableBody ? tableBody.querySelectorAll("tr") : [];
    
    const modal = document.getElementById("nuevo-matafuego-modal");
    const openBtn = document.getElementById("nuevo-matafuego-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");

    // ===============================
    // 1. Lógica del Modal
    // ===============================
    if (openBtn && modal) {
        openBtn.addEventListener("click", () => {
            modal.classList.remove("hidden");
        });
    }

    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
        });
    }

    // ===============================
    // 2. Envío del Formulario (AJAX)
    // ===============================
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            // Limpiar datos vacíos para que la API no falle (especialme fechas)
            for (const key in data) {
                if (data[key] === "") {
                    delete data[key];
                }
            }
            
            try {
                const response = await fetch("http://127.0.0.1:8000/api/matafuegos/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(data),
                });

                if (response.ok) {
                    alert("✅ Matafuego agregado correctamente");
                    modal.classList.add("hidden");
                    form.reset();
                    location.reload(); // Recarga la página para mostrar el nuevo
                } else {
                    const errorData = await response.json();
                    console.error("Error de la API:", errorData);
                    // Mostrar un error más descriptivo
                    let errorMsg = "❌ Error al agregar. Revisa los campos.\n";
                    if (errorData.numero_serie) {
                        errorMsg += `Número de Serie: ${errorData.numero_serie[0]}`;
                    }
                    alert(errorMsg);
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión con el servidor.");
            }
        });
    }

    // ===============================
    // 3. Buscador en la tabla
    // ===============================
    if (searchInput && rows.length > 0) {
        searchInput.addEventListener("keyup", function () {
            const filter = this.value.toLowerCase();

            rows.forEach(row => {
                // Si la fila es la de "No hay matafuegos", no la filtramos
                if (row.cells.length === 1) return; 

                // Busca en todas las celdas de la fila
                const text = row.innerText.toLowerCase();
                row.style.display = text.includes(filter) ? "" : "none";
            });
        });
    }

    // ===============================
    // 4. Resaltar filas según vencimiento
    // (Tu lógica original, ¡está perfecta!)
    // ===============================
    if (rows.length > 0) {
        const hoy = new Date();
        // Ponemos la hora a 00:00:00 para comparar solo fechas
        hoy.setHours(0, 0, 0, 0); 

        rows.forEach(row => {
            if (row.cells.length === 1) return; // Saltar fila "empty"

            // Indices de las columnas (corregidos por la col 'Cliente')
            // celda 7 = Vto. Carga
            // celda 9 = Vto. PH
            const vtoCargaStr = row.cells[7].innerText;
            const vtoPHStr = row.cells[9].innerText;

            let vencido = false;
            let porVencer = false;
            
            const fechasVto = [];
            if (vtoCargaStr && vtoCargaStr !== '---') {
                fechasVto.push(new Date(vtoCargaStr));
            }
            if (vtoPHStr && vtoPHStr !== '---') {
                fechasVto.push(new Date(vtoPHStr));
            }

            if (fechasVto.length === 0) {
                row.classList.add("green"); // Vigente si no tiene fechas
                return;
            }

            for (const vto of fechasVto) {
                if (vto < hoy) {
                    vencido = true;
                    break;
                }
                const diffDias = (vto - hoy) / (1000 * 60 * 60 * 24);
                if (diffDias <= 60) {
                    porVencer = true;
                }
            }

            if (vencido) {
                row.classList.add("red-row"); // Vencido
            } else if (porVencer) {
                row.classList.add("yellow-row"); // Por vencer
            } else {
                row.classList.add("green-row"); // Vigente
            }
        });
    }

    // ===============================
    // 5. Estilos CSS para las filas
    // (Añade esto a matafuegos.css)
    // ===============================
    // (Esto es solo un recordatorio)
});