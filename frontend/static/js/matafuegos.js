document.addEventListener("DOMContentLoaded", function () {
    
    // ===============================
    // 1. OBTENER DATOS Y ELEMENTOS
    // ===============================
    
    // Datos de Django (pasados con json_script)
    const allClientes = JSON.parse(document.getElementById('clientes-data').textContent);
    
    // Elementos del DOM
    const searchInput = document.getElementById("search");
    const clientResultsContainer = document.getElementById("client-search-results");
    const searchPrompt = document.getElementById("search-prompt");
    
    const matafuegosTableContainer = document.getElementById("matafuegos-table-container");
    const matafuegosTbody = document.getElementById("matafuegos-tbody");
    const matafuegosTableTitle = document.querySelector("#table-title span");
    const allMatafuegosRows = Array.from(matafuegosTbody.querySelectorAll('tr[data-cliente-id]'));

    // Referencias del Modal (código que ya teníamos)
    const modal = document.getElementById("nuevo-matafuego-modal");
    const openBtn = document.getElementById("nuevo-matafuego-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");

    // ===============================
    // 2. LÓGICA DE BÚSQUEDA DE CLIENTES
    // ===============================

    searchInput.addEventListener("input", () => {
        const term = searchInput.value.toLowerCase().trim();

        // Si la barra está vacía, resetear la vista
        if (term.length === 0) {
            searchPrompt.style.display = 'block'; // Mostrar "Escribe para buscar..."
            clientResultsContainer.innerHTML = ''; // Limpiar resultados
            matafuegosTableContainer.classList.add('hidden'); // Ocultar tabla MF
            return;
        }

        searchPrompt.style.display = 'none'; // Ocultar mensaje
        
        // Buscar en la lista de clientes
        const matchingClients = allClientes.filter(cliente => {
            const nombre = (cliente.nombre || '').toLowerCase();
            const apellido = (cliente.apellido || '').toLowerCase();
            const dni = (cliente.dni || '').toLowerCase();
            const fullName = `${nombre} ${apellido}`;
            
            return fullName.includes(term) || dni.includes(term);
        });

        displayClientResults(matchingClients);
    });

    /**
     * Muestra la lista de clientes que coinciden con la búsqueda
     */
    function displayClientResults(clients) {
        clientResultsContainer.innerHTML = ''; // Limpiar resultados anteriores
        
        if (clients.length === 0) {
            clientResultsContainer.innerHTML = '<div class="client-result-item no-match">No se encontraron clientes.</div>';
            return;
        }

        clients.forEach(cliente => {
            const item = document.createElement('div');
            item.className = 'client-result-item';
            // Guardamos el ID y el nombre para usarlos al hacer clic
            item.dataset.clienteId = cliente.id;
            item.dataset.clienteNombre = `${cliente.nombre} ${cliente.apellido}`;

            item.innerHTML = `
                <div class="client-info">
                    <strong>${cliente.nombre} ${cliente.apellido}</strong>
                    <span>ID: ${cliente.id}</span>
                    <span>DNI: ${cliente.dni || '---'}</span>
                    <span>Tel: ${cliente.telefono || '---'}</span>
                </div>
                <div class="client-arrow">
                    <i class="fas fa-chevron-down flecha-cliente"></i>
                </div>
            `;
            clientResultsContainer.appendChild(item);
        });
    }

    // ===============================
    // 3. MOSTRAR MATAFUEGOS (Al hacer clic)
    // ===============================

    // Usamos delegación de eventos en el contenedor de resultados
    clientResultsContainer.addEventListener('click', (e) => {
        // Buscamos el item de cliente más cercano al que se hizo clic
        const clientItem = e.target.closest('.client-result-item');
        if (!clientItem || clientItem.classList.contains('no-match')) {
            return; // No se hizo clic en un cliente válido
        }

        const clienteId = clientItem.dataset.clienteId;
        const clienteNombre = clientItem.dataset.clienteNombre;
        
        // Resaltar cliente seleccionado
        document.querySelectorAll('.client-result-item').forEach(item => item.classList.remove('selected'));
        clientItem.classList.add('selected');

        // Rotar la flecha
        const arrow = clientItem.querySelector('.flecha-cliente');
        if (arrow) arrow.classList.toggle('open');
        
        showMatafuegosFor(clienteId, clienteNombre);
    });

    /**
     * Filtra y muestra la tabla de matafuegos para un cliente específico
     */
    function showMatafuegosFor(clienteId, clienteNombre) {
        let count = 0;
        
        // Vaciamos el Tbody para llenarlo con las filas filtradas
        matafuegosTbody.innerHTML = ''; 

        allMatafuegosRows.forEach(row => {
            if (row.dataset.clienteId === clienteId) {
                matafuegosTbody.appendChild(row); // Añadimos la fila que coincide
                count++;
            }
        });

        // Si no se encontró ninguno, mostrar mensaje
        if (count === 0) {
            matafuegosTbody.innerHTML = '<tr><td colspan="12">Este cliente no tiene matafuegos registrados.</td></tr>';
        }

        // Actualizar título y mostrar la tabla
        matafuegosTableTitle.textContent = clienteNombre;
        matafuegosTableContainer.classList.remove('hidden');
    }

    // ===============================
    // 4. LÓGICA DEL MODAL (Sin cambios)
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
    // ... (Aquí va el resto de tu lógica del form.addEventListener("submit", ...) ...
    // ... que ya tenías de la respuesta anterior para enviar el formulario)
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            for (const key in data) {
                if (data[key] === "") delete data[key];
            }
            
            try {
                const response = await fetch("http://127.0.0.1:8000/api/matafuegos/", {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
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
                alert("❌ Error de conexión con el servidor.");
            }
        });
    }
});