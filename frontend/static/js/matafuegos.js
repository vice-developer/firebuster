document.addEventListener("DOMContentLoaded", function () {
    
    // ===============================
    // 1. OBTENER DATOS Y ELEMENTOS
    // ===============================
    
    let allClientes = [];
    let allMatafuegos = [];
    
    try {
        allClientes = JSON.parse(document.getElementById('clientes-data')?.textContent || '[]');
        allMatafuegos = JSON.parse(document.getElementById('matafuegos-data')?.textContent || '[]');
    } catch (e) {
        console.error("Error parsing data from Django:", e);
    }
    
    // Elementos del DOM
    const searchInput = document.getElementById("search");
    const clientResultsContainer = document.getElementById("client-search-results");
    const searchPrompt = document.getElementById("search-prompt");
    
    // Referencias del Modal
    const modal = document.getElementById("nuevo-matafuego-modal");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");
    const modalTitle = modal?.querySelector('h2');
    const modalSubmitBtn = modal?.querySelector('button[type="submit"]'); // ID es 'submit-btn', no 'modalSubmitBtn'

    // ===============================
    // 2. LÓGICA DE BÚSQUEDA (Sin cambios)
    // ===============================
    searchInput.addEventListener("input", () => {
        const term = searchInput.value.toLowerCase().trim();
        if (term.length === 0) {
            searchPrompt.style.display = 'block';
            clientResultsContainer.innerHTML = '';
            return;
        }
        searchPrompt.style.display = 'none';
        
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

    // ===============================
    // 3. LÓGICA DE DISPLAY (Sin cambios)
    // ===============================
    function displayClientResults(clients) {
        clientResultsContainer.innerHTML = ''; 
        if (clients.length === 0) {
            clientResultsContainer.innerHTML = '<div class="client-result-item no-match">No se encontraron clientes.</div>';
            return;
        }
        clients.forEach(cliente => {
            const clientMatafuegos = allMatafuegos.filter(mf => mf.cliente === cliente.id);
            let matafuegosHtml = '';
            if (clientMatafuegos.length > 0) {
                matafuegosHtml = '<table class="subtabla">'; 
                matafuegosHtml += `
                    <thead>
                        <tr>
                            <th>Marca</th> <th>Número</th> <th>Tipo</th> <th>Kilos</th>
                            <th>Año Fab.</th> <th>F. Carga</th> <th>Vto. Carga</th>
                            <th>F. PH</th> <th>Vto. PH</th> <th>Ubicación</th>
                            <th>Acciones</th> 
                        </tr>
                    </thead>
                    <tbody>
                `;
                clientMatafuegos.forEach(mf => {
                    const mfId = mf.id_matafuego; 
                    matafuegosHtml += `
                        <tr data-matafuego-id="${mfId}"> 
                            <td>${mf.marca || '---'}</td> <td>${mf.numero_serie || '---'}</td>
                            <td>${mf.tipo || '---'}</td> <td>${mf.kilos || '---'}</td>
                            <td>${mf.fecha_fabricacion || '---'}</td> <td>${mf.fecha_carga || '---'}</td>
                            <td>${mf.vto_carga || '---'}</td> <td>${mf.fecha_ph || '---'}</td>
                            <td>${mf.vto_ph || '---'}</td> <td>${mf.ubicacion || '---'}</td>
                            <td class="subtabla-actions">
                                <i class="fas fa-pencil-alt action-edit" data-id="${mfId}" title="Editar Matafuego"></i>
                                <i class="fas fa-trash-alt action-delete" data-id="${mfId}" title="Eliminar Matafuego"></i>
                            </td>
                        </tr>
                    `;
                });
                matafuegosHtml += '</tbody></table>';
            } else {
                matafuegosHtml = '<div class="subtabla-empty">Este cliente no tiene matafuegos registrados.</div>';
            }
            matafuegosHtml += `
                <button class="btn-agregar-mf-a-cliente" data-cliente-id="${cliente.id}">
                    + Agregar Matafuego a este Cliente
                </button>
            `;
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
    // 4. MANEJO DE CLICS (Con Editar y Borrar)
    // ===============================
    clientResultsContainer.addEventListener('click', (e) => {
        
        // --- Escenario 1: Clic en "+ Agregar" ---
        const addButton = e.target.closest('.btn-agregar-mf-a-cliente');
        if (addButton && modal) {
            e.stopPropagation(); 
            const clienteId = addButton.dataset.clienteId; 
            const clienteDropdown = modal.querySelector("#cliente");
            
            resetModalToCreateMode(); // ✅ LLAMA A LA FUNCIÓN QUE LIMPIA
            
            if (clienteDropdown) {
                clienteDropdown.value = clienteId; // Pre-selecciona el cliente
            }
            modal.classList.remove("hidden");
            return; 
        }

        // --- Escenario 2: Clic en "Borrar" ---
        const deleteButton = e.target.closest('.action-delete');
        if (deleteButton) {
            e.stopPropagation();
            const matafuegoId = deleteButton.dataset.id;
            handleDeleteMatafuego(matafuegoId);
            return;
        }

        // --- Escenario 3: Clic en "Editar" ---
        const editButton = e.target.closest('.action-edit');
        if (editButton && modal) {
            e.stopPropagation();
            const matafuegoId = editButton.dataset.id;
            handleEditMatafuego(matafuegoId);
            return;
        }

        // --- Escenario 4: Clic en la barra de info (Acordeón) ---
        const infoBar = e.target.closest('.client-info-bar');
        if (infoBar) {
            const clientItem = infoBar.closest('.client-result-item');
            const detailsContainer = clientItem.querySelector('.client-matafuegos-details');
            const arrow = infoBar.querySelector('.flecha-cliente');

            if (!detailsContainer || !arrow) return;

            const isHidden = detailsContainer.classList.toggle('hidden');
            arrow.classList.toggle('open', !isHidden);
            
            document.querySelectorAll('.client-result-item').forEach(item => {
                if (item !== clientItem) {
                    item.querySelector('.client-matafuegos-details')?.classList.add('hidden');
                    item.querySelector('.flecha-cliente')?.classList.remove('open');
                }
            });
        }
    });

    // ===============================
    // 5. LÓGICA DEL MODAL (Limpia, sin seguridad)
    // ===============================

    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
            resetModalToCreateMode(); // ✅ Limpia el modal al cancelar
        });
    }
    
    if (form && modal) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            for (const key in data) { if (data[key] === "") delete data[key]; }

// --- Lógica de Edición/Creación ---
            const editId = form.dataset.editId; // Verifica si estamos en modo edición
            let url = "http://127.0.0.1:8000/api/matafuegos/";
            let method = "POST";

            if (editId) {
                url = `http://127.0.0.1:8000/api/matafuegos/${editId}/`; 
                method = "PUT";
                
                // ✅ ¡LA SOLUCIÓN!
                // Volvemos a añadir el ID del cliente que el 'disabled' eliminó.
                data.cliente = form.querySelector("#cliente").value; 
            }
            // ---------------------------------
            try {
                const response = await fetch(url, {
                    method: method,
                    headers: { "Content-Type": "application/json" }, 
                    body: JSON.stringify(data),
                });
                
                if (response.ok) {
                    const alertMsg = editId ? "✅ Matafuego actualizado correctamente" : "✅ Matafuego agregado correctamente";
                    alert(alertMsg);
                    location.reload(); 
                } else {
                    const errorData = await response.json();
                    alert(`❌ Error al guardar: ${errorData.detail || 'Revisa los campos'}`);
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión con el servidor.");
            }
        });
    }

    // ===============================
    // 6. FUNCIONES HELPER (¡AQUÍ ESTÁ LA SOLUCIÓN!)
    // ===============================

    /**
     * Resetea el modal a su estado original (para "Crear Nuevo")
     */
    function resetModalToCreateMode() {
        if (!form || !modalTitle || !modalSubmitBtn) return;
        
        form.reset(); // ✅ ¡ESTA LÍNEA LIMPIA EL FORMULARIO!
        delete form.dataset.editId; // Quita el ID de edición
        
        modalTitle.textContent = "Nuevo Matafuego";
        modalSubmitBtn.textContent = "Agregar Matafuego +";
        
        const clienteDropdown = form.querySelector("#cliente");
        if (clienteDropdown) {
            clienteDropdown.disabled = false; // Habilita el dropdown de cliente
        }
    }

    /**
     * Prepara y abre el modal para "Editar" un matafuego
     */
    function handleEditMatafuego(matafuegoId) {
        const mf = allMatafuegos.find(m => m.id_matafuego == matafuegoId);
        if (!mf) {
            alert("Error: No se encontraron los datos del matafuego.");
            return;
        }

        if (!form || !modalTitle || !modalSubmitBtn) return;

        // 1. Poner el formulario en "Modo Edición"
        form.dataset.editId = matafuegoId;

        // 2. Cambiar textos del modal
        modalTitle.textContent = `Editando Matafuego (N/S: ${mf.numero_serie})`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        // 3. Rellenar el formulario (¡VERIFICA ESTOS IDs!)
        //    Estos IDs coinciden con el HTML que me pasaste.
        form.querySelector("#cliente").value = mf.cliente;
        form.querySelector("#cliente").disabled = true; // No dejamos cambiar el cliente
        form.querySelector("#marca").value = mf.marca || '';
        form.querySelector("#numero_serie").value = mf.numero_serie || '';
        form.querySelector("#tipo").value = mf.tipo || '';
        form.querySelector("#kilos").value = mf.kilos || '';
        form.querySelector("#fecha_fabricacion").value = mf.fecha_fabricacion || '';
        form.querySelector("#fecha_carga").value = mf.fecha_carga || '';
        form.querySelector("#fecha_ph").value = mf.fecha_ph || '';
        form.querySelector("#ubicacion").value = mf.ubicacion || '';

        // 4. Abrir el modal
        modal.classList.remove("hidden");
    }

    /**
     * Maneja el borrado de un matafuego (Limpio)
     */
    async function handleDeleteMatafuego(matafuegoId) {
        if (!confirm('¿Estás seguro de que deseas eliminar este matafuego? Esta acción no se puede deshacer.')) {
            return;
        }

        try {
            const response = await fetch(`http://127.0.0.1:8000/api/matafuegos/${matafuegoId}/`, {
                method: 'DELETE',
            });

            if (response.status === 204) {
                alert("✅ Matafuego eliminado correctamente.");
                location.reload();
            } else {
                alert("❌ Error: No se pudo eliminar el matafuego.");
            }
        } catch (error) {
            console.error("Error de red al eliminar:", error);
            alert("❌ Error de conexión con el servidor.");
        }
    }
});