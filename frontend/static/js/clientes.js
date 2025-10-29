// ✅ ESPERA A QUE TODO EL HTML ESTÉ CARGADO
document.addEventListener("DOMContentLoaded", () => {

    // --- Mostrar/Ocultar Modal ---
    const modal = document.getElementById("nuevo-cliente-modal");
    const openBtn = document.getElementById("nuevo-cliente-btn");
    const cancelBtn = document.getElementById("cancel-btn");

    // Búsqueda simple en la tabla
    const searchInput = document.getElementById('search');
    const table = document.getElementById('clientes-table').getElementsByTagName('tbody')[0];
    
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const filter = searchInput.value.toLowerCase();
            for (let row of table.rows) {
                const text = row.cells[1].textContent.toLowerCase();
                row.style.display = text.includes(filter) ? '' : 'none';
            }
        });
    }

    if (openBtn) {
        openBtn.addEventListener("click", () => {
            modal.classList.remove("hidden");
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
        });
    }


    // --- Envío del formulario sin recargar la página ---
    const form = document.getElementById("nuevo-cliente-form");

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
        
            // (Aquí va el código de fetch que corregimos en el paso anterior)
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
        
            try {
                const response = await fetch("http://127.0.0.1:8000/api/clientes/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(data), 
                });
        
                if (response.ok) {
                    alert("✅ Cliente agregado correctamente");
                    modal.classList.add("hidden");
                    form.reset();
                    location.reload(); 
                } else {
                    const errorData = await response.json();
                    console.error("Error de la API:", errorData);
                    alert("❌ Error al agregar cliente. Revisa la consola.");
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión. Revisa que el backend esté funcionando.");
            }
        });
    }

// ✅ CIERRE DEL 'DOMContentLoaded'
});