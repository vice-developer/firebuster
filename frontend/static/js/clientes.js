document.addEventListener("DOMContentLoaded", () => {

    // Seguridad: verificar sesión activa
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    let allClientes = [];

    const modal = document.getElementById("nuevo-cliente-modal");
    const openBtn = document.getElementById("nuevo-cliente-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-cliente-form");
    const searchInput = document.getElementById('search');
    const tableBody = document.getElementById('clientes-table')?.getElementsByTagName('tbody')[0];
    const totalClientesEl = document.getElementById('total-clientes');
    const modalTitle = modal?.querySelector('h2');
    const modalSubmitBtn = modal?.querySelector('button[type="submit"]');

    // ===============================================
    // 1. Fetch y render de clientes
    // ===============================================
    async function cargarClientes() {
        if (!tableBody) return;
        tableBody.innerHTML = '<tr><td colspan="7">Cargando clientes...</td></tr>';

        try {
            const response = await fetch("http://" + window.location.hostname + ":8000/api/clientes/", {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.status === 401) {
                alert("Tu sesión ha expirado. Por favor, inicia sesión de nuevo.");
                window.location.href = "/login/";
                return;
            }
            if (!response.ok) throw new Error('Error del servidor al cargar clientes');

            allClientes = await response.json();

            // Restaurar búsqueda guardada si existe
            const savedSearch = sessionStorage.getItem('fb_clientes_search') || '';
            if (searchInput) searchInput.value = savedSearch;

            renderClientes(savedSearch ? filtrarClientes(savedSearch) : allClientes);

        } catch (error) {
            console.error("Error en cargarClientes:", error);
            tableBody.innerHTML = '<tr><td colspan="7">Error al cargar los datos. Revisa tu conexión.</td></tr>';
        }
    }

    function filtrarClientes(term) {
        const q = term.toLowerCase();
        return allClientes.filter(c =>
            `${c.nombre} ${c.apellido}`.toLowerCase().includes(q) ||
            (c.dni || '').toLowerCase().includes(q) ||
            (c.telefono || '').toLowerCase().includes(q) ||
            (c.email || '').toLowerCase().includes(q) ||
            (c.direccion || '').toLowerCase().includes(q)
        );
    }

    function renderClientes(clientes) {
        if (!tableBody) return;
        tableBody.innerHTML = '';

        if (clientes.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7">No se encontraron clientes.</td></tr>';
        } else {
            clientes.forEach(cliente => {
                const row = tableBody.insertRow();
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

        if (totalClientesEl) totalClientesEl.textContent = clientes.length;
    }

    cargarClientes();

    // ===============================================
    // 2. Búsqueda en tiempo real — DNI, nombre, tel, email, dirección
    // ===============================================
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            const term = searchInput.value;
            sessionStorage.setItem('fb_clientes_search', term);
            renderClientes(term ? filtrarClientes(term) : allClientes);
        });
    }

    // ===============================================
    // 3. Modal — Abrir / Cerrar
    // ===============================================
    if (openBtn && modal) {
        openBtn.addEventListener("click", () => {
            resetModalToCreateMode();
            modal.classList.remove("hidden");
        });
    }

    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
            resetModalToCreateMode();
        });
    }

    // ===============================================
    // 4. Delegación de eventos — Editar y Borrar
    // ===============================================
    if (tableBody) {
        tableBody.addEventListener('click', (e) => {
            const editButton = e.target.closest('.action-edit');
            if (editButton && modal) {
                e.stopPropagation();
                handleEditCliente(editButton.dataset.id);
                return;
            }

            const deleteButton = e.target.closest('.action-delete');
            if (deleteButton) {
                e.stopPropagation();
                handleDeleteCliente(deleteButton.dataset.id);
            }
        });
    }

    // ===============================================
    // 5. Envío de formulario — Crear / Editar
    // ===============================================
    if (form && modal) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(form).entries());
            const editId = form.dataset.editId;

            let url = "http://" + window.location.hostname + ":8000/api/clientes/";
            let method = "POST";
            if (editId) {
                url = `http://${window.location.hostname}:8000/api/clientes/${editId}/`;
                method = "PUT";
            }

            try {
                const response = await fetch(url, {
                    method,
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify(data),
                });

                if (response.ok) {
                    alert(editId ? "✅ Cliente actualizado" : "✅ Cliente agregado");
                    modal.classList.add("hidden");
                    resetModalToCreateMode();
                    await cargarClientes();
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
    // 6. Helpers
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
        if (!cliente || !form || !modalTitle || !modalSubmitBtn) return;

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
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.status === 204) {
                alert("✅ Cliente y sus matafuegos asociados eliminados.");
                await cargarClientes();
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