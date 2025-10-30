document.addEventListener("DOMContentLoaded", () => {
    
    // --- Referencia global para guardar los datos
    let allClientes = [];

    // --- Referencias del DOM ---
    const modal = document.getElementById("nuevo-cliente-modal");
    const openBtn = document.getElementById("nuevo-cliente-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-cliente-form");
    const searchInput = document.getElementById('search');
    const tableBody = document.getElementById('clientes-table')?.getElementsByTagName('tbody')[0];
    const totalClientesEl = document.getElementById('total-clientes');
    
    // Referencias del Modal (para Editar/Crear)
    const modalTitle = modal?.querySelector('h2');
    const modalSubmitBtn = modal?.querySelector('button[type="submit"]'); // ID es 'submit-btn'

    // ===============================================
    // 1. Cargar la lista inicial de Clientes
    // ===============================================
    async function cargarClientes() {
        if (!tableBody) {
            console.error("No se encontró el <tbody> de la tabla.");
            return;
        }
        tableBody.innerHTML = '<tr><td colspan="7">Cargando clientes...</td></tr>';

        try {
            const response = await fetch("http://127.0.0.1:8000/api/clientes/", {
                method: 'GET'
            });

            if (!response.ok) {
                throw new Error('Error del servidor al cargar clientes');
            }

            const clientes = await response.json();
            allClientes = clientes; // Guardamos los datos globalmente

            tableBody.innerHTML = ''; // Limpiar la tabla
            if (clientes.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="7">No hay clientes registrados.</td></tr>';
            } else {
                clientes.forEach(cliente => {
                    const row = tableBody.insertRow();
                    // ✅ AÑADIMOS CLASES E ID A LOS BOTONES
                    row.innerHTML = `
                        <td>${cliente.id}</td>
                        <td>${cliente.nombre} ${cliente.apellido}</td>
                        <td>${cliente.dni || '---'}</td>
                        <td>${cliente.direccion || '---'}</td>
                        <td>${cliente.telefono || '---'}</td>
                        <td>${cliente.email || '---'}</td>
                        <td class="actions">
                            <i class="fas fa-pencil-alt action-edit" data-id="${cliente.id}" title="Editar Cliente"></i>
                            <i class="fas fa-trash-alt action-delete" data-id="${cliente.id}" title="Eliminar Cliente"></i>
                        </td>
                    `;
                });
            }
            
            if (totalClientesEl) {
                totalClientesEl.textContent = clientes.length;
            }

        } catch (error) {
            console.error("Error en cargarClientes:", error);
            tableBody.innerHTML = '<tr><td colspan="7">Error al cargar los datos. Revisa tu conexión.</td></tr>';
        }
    }

    // --- Llamar a la función al cargar la página ---
    cargarClientes();

    // ===============================================
    // 2. Lógica de Búsqueda y Modal (Abrir/Cerrar)
    // ===============================================

    if (searchInput && tableBody) {
        searchInput.addEventListener('input', () => {
            const filter = searchInput.value.toLowerCase();
            for (let row of tableBody.rows) {
                const cell = row.cells[1]; 
                if (cell) { 
                    const text = cell.textContent?.toLowerCase() || '';
                    row.style.display = text.includes(filter) ? '' : 'none';
                }
            }
        });
    }

    if (openBtn && modal) {
        openBtn.addEventListener("click", () => {
            resetModalToCreateMode(); // ✅ Limpiamos el modal
            modal.classList.remove("hidden");
        });
    }

    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
            resetModalToCreateMode(); // ✅ Limpiamos el modal
        });
    }

    // ===============================================
    // 3. ✅ NUEVO: Listener para Editar y Borrar
    // ===============================================
    if (tableBody) {
        tableBody.addEventListener('click', (e) => {
            const editButton = e.target.closest('.action-edit');
            if (editButton && modal) {
                e.stopPropagation();
                const clienteId = editButton.dataset.id;
                handleEditCliente(clienteId);
                return;
            }

            const deleteButton = e.target.closest('.action-delete');
            if (deleteButton) {
                e.stopPropagation();
                const clienteId = deleteButton.dataset.id;
                handleDeleteCliente(clienteId);
                return;
            }
        });
    }

    // ===============================================
    // 4. Envío de Formulario (MODIFICADO para Editar/Crear)
    // ===============================================
    if (form && modal) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            const editId = form.dataset.editId;
            let url = "http://127.0.0.1:8000/api/clientes/";
            let method = "POST";
            if (editId) {
                url = `http://127.0.0.1:8000/api/clientes/${editId}/`;
                method = "PUT";
            }

            try {
                const response = await fetch(url, {
                    method: method,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data), 
                });
        
                if (response.ok) {
                    const msg = editId ? "✅ Cliente actualizado" : "✅ Cliente agregado";
                    alert(msg);
                    modal.classList.add("hidden");
                    resetModalToCreateMode();
                    cargarClientes(); // Recargar la tabla
                } else {
                    const errorData = await response.json();
                    alert(`❌ Error al guardar cliente: ${errorData.detail || 'Revisa los campos'}`);
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión.");
            }
        });
    }

    // ===============================================
    // 5. ✅ NUEVO: Funciones Helper (Editar/Borrar/Resetear)
    // ===============================================
    
    /**
     * Resetea el modal a su estado original (para "Crear Nuevo")
     */
    function resetModalToCreateMode() {
        if (!form || !modalTitle || !modalSubmitBtn) return;
        
        form.reset(); 
        delete form.dataset.editId;
        
        modalTitle.textContent = "Nuevo Cliente";
        modalSubmitBtn.textContent = "Agregar Cliente +";
    }

    /**
     * Prepara y abre el modal para "Editar" un cliente
     */
    function handleEditCliente(clienteId) {
        const cliente = allClientes.find(c => c.id == clienteId);
        if (!cliente) {
            alert("Error: No se encontraron los datos del cliente.");
            return;
        }

        if (!form || !modalTitle || !modalSubmitBtn) return;

        // 1. Poner el formulario en "Modo Edición"
        form.dataset.editId = clienteId;

        // 2. Cambiar textos del modal
        modalTitle.textContent = `Editando Cliente: ${cliente.nombre} ${cliente.apellido}`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        // 3. Rellenar el formulario (Basado en el HTML de clientes que vi antes)
        form.querySelector("#nombre").value = cliente.nombre || '';
        form.querySelector("#apellido").value = cliente.apellido || '';
        form.querySelector("#dni").value = cliente.dni || ''; // Asumiendo ID 'dni'
        form.querySelector("#direccion").value = cliente.direccion || ''; // Asumiendo ID 'direccion'
        form.querySelector("#telefono").value = cliente.telefono || '';
        form.querySelector("#email").value = cliente.email || '';

        // 4. Abrir el modal
        modal.classList.remove("hidden");
    }

    /**
     * Maneja el borrado de un cliente
     */
    async function handleDeleteCliente(clienteId) {
        // ⚠️ ¡ADVERTENCIA SOBRE CASCADE!
        if (!confirm('¿Estás seguro de que deseas eliminar este cliente?\n\n¡¡ATENCIÓN!! Esto borrará PERMANENTEMENTE todos los matafuegos asociados a este cliente.')) {
            return;
        }

        try {
            const response = await fetch(`http://127.0.0.1:8000/api/clientes/${clienteId}/`, {
                method: 'DELETE',
            });

            if (response.status === 204) {
                alert("✅ Cliente y sus matafuegos asociados eliminados.");
                cargarClientes(); // Recargar la tabla
            } else {
                alert("❌ Error: No se pudo eliminar el cliente.");
            }
        } catch (error) {
            console.error("Error de red al eliminar:", error);
            alert("❌ Error de conexión con el servidor.");
        }
    }
});