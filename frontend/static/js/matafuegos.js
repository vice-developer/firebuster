document.addEventListener("DOMContentLoaded", function () {
    
    // ===============================
    // 1. OBTENER DATOS Y ELEMENTOS
    // ===============================
    
    // Datos de Django (pasados con json_script)
    const allClientes = JSON.parse(document.getElementById('clientes-data').textContent);
    const allMatafuegos = JSON.parse(document.getElementById('matafuegos-data').textContent); // ✅ NUEVO
    
    // Elementos del DOM
    const searchInput = document.getElementById("search");
    const clientResultsContainer = document.getElementById("client-search-results");
    const searchPrompt = document.getElementById("search-prompt");
    
    // --- Referencias a la tabla global ELIMINADAS ---

    // Referencias del Modal (código que ya teníamos)
    const modal = document.getElementById("nuevo-matafuego-modal");
    const openBtn = document.getElementById("nuevo-matafuego-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");

    // ===============================
    // 2. LÓGICA DE BÚSQUEDA (MODIFICADA)
    // ===============================

    searchInput.addEventListener("input", () => {
        const term = searchInput.value.toLowerCase().trim();

        if (term.length === 0) {
            searchPrompt.style.display = 'block';
            clientResultsContainer.innerHTML = '';
            return;
        }

        searchPrompt.style.display = 'none';
        
        // Filtro de clientes (el que ya corregimos)
        const matchingClients = allClientes.filter(cliente => {
            const nombre = (cliente.nombre || '').toLowerCase();
            const apellido = (cliente.apellido || '').toLowerCase();
            const dni = (cliente.dni || '').toLowerCase();
            const fullName = `${nombre} ${apellido}`;
            const telefono = (cliente.telefono || '').toLowerCase();
            const id = (cliente.id || '').toString().toLowerCase(); 
            
            return fullName.includes(term) || dni.includes(term) || telefono.includes(term) || id.includes(term);
        });

        displayClientResults(matchingClients);
    });

    /**
     * Muestra la lista de clientes Y construye sus tablas de matafuegos ocultas
     */
/**
     * Muestra la lista de clientes Y construye sus tablas de matafuegos ocultas
     */
    function displayClientResults(clients) {
        clientResultsContainer.innerHTML = ''; // Limpiar resultados anteriores
        
        if (clients.length === 0) {
            clientResultsContainer.innerHTML = '<div class="client-result-item no-match">No se encontraron clientes.</div>';
            return;
        }

        clients.forEach(cliente => {
            // 1. Encontrar los matafuegos de ESTE cliente
            const clientMatafuegos = allMatafuegos.filter(mf => mf.cliente === cliente.id);

            // 2. Construir el HTML de la sub-tabla
            let matafuegosHtml = '';
            if (clientMatafuegos.length > 0) {
                // (Aquí va tu <table class="subtabla">...</table>, sin cambios)
                matafuegosHtml = '<table class="subtabla">'; 
                matafuegosHtml += `
                    <thead>
                        <tr>
                            <th>Marca</th> <th>Número</th> <th>Tipo</th> <th>Kilos</th>
                            <th>Año Fab.</th> <th>F. Carga</th> <th>Vto. Carga</th>
                            <th>F. PH</th> <th>Vto. PH</th> <th>Ubicación</th>
                        </tr>
                    </thead>
                    <tbody>
                `;
                clientMatafuegos.forEach(mf => {
                    matafuegosHtml += `
                        <tr>
                            <td>${mf.marca || '---'}</td> <td>${mf.numero_serie || '---'}</td>
                            <td>${mf.tipo || '---'}</td> <td>${mf.kilos || '---'}</td>
                            <td>${mf.fecha_fabricacion || '---'}</td> <td>${mf.fecha_carga || '---'}</td>
                            <td>${mf.vto_carga || '---'}</td> <td>${mf.fecha_ph || '---'}</td>
                            <td>${mf.vto_ph || '---'}</td> <td>${mf.ubicacion || '---'}</td>
                        </tr>
                    `;
                });
                matafuegosHtml += '</tbody></table>';
            } else {
                matafuegosHtml = '<div class="subtabla-empty">Este cliente no tiene matafuegos registrados.</div>';
            }

            // ✅ --- INICIO: AÑADIR BOTÓN AL HTML ---
            // Añadimos el botón después de la tabla/mensaje, y le pasamos el ID del cliente
            matafuegosHtml += `
                <button class="btn-agregar-mf-a-cliente" data-cliente-id="${cliente.id}">
                    + Agregar Matafuego a este Cliente
                </button>
            `;
            // ✅ --- FIN: AÑADIR BOTÓN AL HTML ---


            // 3. Construir el HTML del item de cliente (Sin cambios)
            const item = document.createElement('div');
            item.className = 'client-result-item';
            
            item.innerHTML = `
                <div class="client-info-bar"> 
                    <div class="client-info">
                        <strong>${cliente.nombre} ${cliente.apellido}</strong>
                        <span>ID: ${cliente.id} | DNI: ${cliente.dni || '---'} | Tel: ${cliente.telefono || '---'}</span>
                    </div>
                    <div class="client-actions">
                        <div class="client-mf-count">
                            Cant: ${clientMatafuegos.length}
                        </div>
                        <div class="client-arrow">
                            <i class="fas fa-chevron-down flecha-cliente"></i>
                        </div>
                    </div>
                </div>
                <div class="client-matafuegos-details hidden"> 
                    ${matafuegosHtml}
                </div>
            `;
            clientResultsContainer.appendChild(item);
        });
    }

    // ===============================
    // 3. MOSTRAR ACORDEÓN / ABRIR MODAL
    // ===============================

    clientResultsContainer.addEventListener('click', (e) => {
        
        // --- Escenario 1: Se hizo clic en el NUEVO BOTÓN "+ Agregar" ---
        const addButton = e.target.closest('.btn-agregar-mf-a-cliente');
        if (addButton) {
            e.stopPropagation(); // Evita que el acordeón se cierre
            
            // Obtenemos el ID del cliente guardado en el botón
            const clienteId = addButton.dataset.clienteId; 
            
            // Buscamos el modal y su dropdown (que ya existen en la página)
            const modal = document.getElementById("nuevo-matafuego-modal");
            const clienteDropdown = modal.querySelector("#cliente");
            
            // ✅ ¡LA MAGIA! Pre-seleccionamos el cliente correcto
            clienteDropdown.value = clienteId;
            
            // Abrimos el modal
            modal.classList.remove("hidden");
            return; // Terminamos la ejecución
        }

        // --- Escenario 2: Se hizo clic en la BARRA DE INFO (para abrir/cerrar) ---
        const infoBar = e.target.closest('.client-info-bar');
        if (infoBar) {
            const clientItem = infoBar.closest('.client-result-item');
            const detailsContainer = clientItem.querySelector('.client-matafuegos-details');
            const arrow = infoBar.querySelector('.flecha-cliente');

            // Alternar (toggle) la visibilidad
            const isHidden = detailsContainer.classList.toggle('hidden');
            arrow.classList.toggle('open', !isHidden);
            
            // Opcional: Cerrar los otros acordeones
            document.querySelectorAll('.client-result-item').forEach(item => {
                if (item !== clientItem) {
                    item.querySelector('.client-matafuegos-details').classList.add('hidden');
                    item.querySelector('.flecha-cliente').classList.remove('open');
                }
            });
        }
    });


    // ===============================
    // 4. LÓGICA DEL MODAL (Sin cambios)
    // ===============================
    if (openBtn && modal) {
        openBtn.addEventListener("click", () => modal.classList.remove("hidden"));
    }
    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => modal.classList.add("hidden"));
    }
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            for (const key in data) {
                if (data[key] === "") delete data[key];
            }
            
            try {
                // Reemplaza 'http://127.0.0.1:8000' por la URL de tu API de backend
                const response = await fetch("http://127.0.0.1:8000/api/matafuegos/", {
                    method: "POST",
                    headers: {"Content-Type": "application/json"}, // Asumiendo que tienes 'simple-jwt' para autenticación
                    body: JSON.stringify(data),
                });
                if (response.ok) {
                    alert("✅ Matafuego agregado correctamente");
                    location.reload(); // Recargar para que los datos nuevos estén disponibles
                } else {
                    const errorData = await response.json();
                    alert(`❌ Error al agregar: ${errorData.numero_serie || 'Revisa los campos'}`);
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión con el servidor.");
            }
        });
    }
});