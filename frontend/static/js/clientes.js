document.addEventListener("DOMContentLoaded", () => {
    
    // --- 🔐 SEGURIDAD: Obtener token al inicio ---
    const token = localStorage.getItem("accessToken");

    // Si no hay token, patear al login inmediatamente
    if (!token) {
        window.location.href = "/login/";
        return;
    }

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
    // 1. Cargar la lista inicial de Clientes (CON TOKEN)
    // ===============================================
    async function cargarClientes() {
        if (!tableBody) {
            console.error("No se encontró el <tbody> de la tabla.");
            return;
        }
        tableBody.innerHTML = '<tr><td colspan="7">Cargando clientes...</td></tr>';
        console.log("Token en localStorage:", token);
        console.log("Header que enviaré:", `Bearer ${token}`);
        try {
            const response = await fetch("http://" + window.location.hostname + ":8000/api/clientes/", {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}` // 🔐 ENVIAR TOKEN
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    alert("Tu sesión ha expirado. Por favor, inicia sesión de nuevo.");
                    window.location.href = "/login/";
                    return;
                }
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
    // 3. Listener para Editar y Borrar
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
    // 4. Envío de Formulario (CON TOKEN)
    // ===============================================
    if (form && modal) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());
            
            const editId = form.dataset.editId;
            let url = "http://" + window.location.hostname + ":8000/api/clientes/";
            let method = "POST";
            if (editId) {
                url = `http://${window.location.hostname}:8000/api/clientes/${editId}/`;
                method = "PUT";
            }

            try {
                const response = await fetch(url, {
                    method: method,
                    headers: { 
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}` // 🔐 ENVIAR TOKEN
                    },
                    body: JSON.stringify(data), 
                });
        
                if (response.ok) {
                    const msg = editId ? "✅ Cliente actualizado" : "✅ Cliente agregado";
                    alert(msg);
                    modal.classList.add("hidden");
                    resetModalToCreateMode();
                    cargarClientes(); // Recargar la tabla
                } else if (response.status === 401) {
                    alert("Tu sesión ha expirado. Por favor, inicia sesión de nuevo.");
                    window.location.href = "/login/";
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
    // 5. Funciones Helper (Editar/Borrar/Resetear)
    // ===============================================
    
    function resetModalToCreateMode() {
        if (!form || !modalTitle || !modalSubmitBtn) return;
        
        form.reset(); 
        delete form.dataset.editId;
        
        modalTitle.textContent = "Nuevo Cliente";
        modalSubmitBtn.textContent = "Aceptar";
    }

    function handleEditCliente(clienteId) {
        const cliente = allClientes.find(c => c.id == clienteId);
        if (!cliente) {
            alert("Error: No se encontraron los datos del cliente.");
            return;
        }

        if (!form || !modalTitle || !modalSubmitBtn) return;

        form.dataset.editId = clienteId;
        modalTitle.textContent = `Editando Cliente: ${cliente.nombre} ${cliente.apellido}`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        form.querySelector("#nombre").value = cliente.nombre || '';
        form.querySelector("#apellido").value = cliente.apellido || '';
        form.querySelector("#dni").value = cliente.dni || ''; 
        form.querySelector("#direccion").value = cliente.direccion || ''; 
        form.querySelector("#telefono").value = cliente.telefono || '';
        form.querySelector("#email").value = cliente.email || '';

        modal.classList.remove("hidden");
    }

    async function handleDeleteCliente(clienteId) {
        if (!confirm('¿Estás seguro de que deseas eliminar este cliente?\n\n¡¡ATENCIÓN!! Esto borrará PERMANENTEMENTE todos los matafuegos asociados a este cliente.')) {
            return;
        }

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/api/clientes/${clienteId}/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}` // 🔐 ENVIAR TOKEN
                }
            });

            if (response.status === 204) {
                alert("✅ Cliente y sus matafuegos asociados eliminados.");
                cargarClientes(); 
            } else if (response.status === 401) {
                alert("Tu sesión ha expirado. Por favor, inicia sesión de nuevo.");
                window.location.href = "/login/";
            } else {
                alert("❌ Error: No se pudo eliminar el cliente.");
            }
        } catch (error) {
            console.error("Error de red al eliminar:", error);
            alert("❌ Error de conexión con el servidor.");
        }
    }
});