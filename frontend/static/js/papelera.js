document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 🔐 1. SEGURIDAD Y VERIFICACIÓN DE ROL
    // ==========================================
    const token = localStorage.getItem("accessToken");
    const usuarioRaw = localStorage.getItem("usuario");
    let usuarioData = {};

    try {
        usuarioData = usuarioRaw ? JSON.parse(usuarioRaw) : {};
    } catch (e) {
        usuarioData = {};
    }

    if (!token) {
        window.location.href = "/login/";
        return;
    }

    if (usuarioData.rol !== 'ADMIN') {
        alert("Acceso denegado. La papelera de reciclaje es exclusiva para administradores.");
        window.location.href = "/dashboard/";
        return;
    }

    const API_BASE = "http://" + window.location.hostname + ":8000";

    // ==========================================
    // 📦 2. ESTADO EN MEMORIA
    // ==========================================
    let clientesBorrados = [];
    let matafuegosBorrados = [];
    let movimientosBorrados = [];
    let currentTab = 'clientes';

    // Elementos DOM
    const countClientes = document.getElementById('count-clientes');
    const countMatafuegos = document.getElementById('count-matafuegos');
    const countMovimientos = document.getElementById('count-movimientos');

    const badgeClientes = document.getElementById('tab-badge-clientes');
    const badgeMatafuegos = document.getElementById('tab-badge-matafuegos');
    const badgeMovimientos = document.getElementById('tab-badge-movimientos');

    const tbodyClientes = document.getElementById('tbody-clientes');
    const tbodyMatafuegos = document.getElementById('tbody-matafuegos');
    const tbodyMovimientos = document.getElementById('tbody-movimientos');

    const searchInput = document.getElementById('papelera-search');
    const btnRefresh = document.getElementById('btn-refresh');

    const modalConfirm = document.getElementById('modal-confirm');
    const modalTitle = document.getElementById('modal-title');
    const modalDesc = document.getElementById('modal-desc');
    const modalBtnCancel = document.getElementById('modal-btn-cancel');
    const modalBtnConfirm = document.getElementById('modal-btn-confirm');

    const toast = document.getElementById('papelera-toast');
    const toastText = document.getElementById('toast-text');

    let pendingRestore = null; // { tipo, id, label }

    // ==========================================
    // 🛠️ 3. HELPERS
    // ==========================================
    function formatearFechaHora(isoString) {
        if (!isoString) return "-";
        try {
            const d = new Date(isoString);
            if (isNaN(d.getTime())) return isoString;
            return d.toLocaleString("es-AR", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });
        } catch (e) {
            return isoString;
        }
    }

    function formatearFecha(dateString) {
        if (!dateString) return "-";
        try {
            const parts = dateString.split("-");
            if (parts.length === 3) {
                return `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
            return dateString;
        } catch (e) {
            return dateString;
        }
    }

    function showToast(mensaje, tipo = "success") {
        if (!toast || !toastText) return;
        toast.className = `papelera-toast ${tipo} show`;
        toastText.textContent = mensaje;
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    // ==========================================
    // 🚀 4. CARGA DE DATOS DE LA API
    // ==========================================
    async function cargarTodosLosDatos() {
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        try {
            const [resClientes, resMatafuegos, resMovimientos] = await Promise.all([
                fetch(`${API_BASE}/api/clientes/papelera/`, { headers }),
                fetch(`${API_BASE}/api/matafuegos/papelera/`, { headers }),
                fetch(`${API_BASE}/api/cuenta_corriente/papelera/`, { headers })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401 || resMovimientos.status === 401) {
                alert("Sesión expirada.");
                localStorage.removeItem("accessToken");
                window.location.href = "/login/";
                return;
            }

            if (resClientes.status === 403) {
                alert("Acceso restringido solo para administradores.");
                window.location.href = "/dashboard/";
                return;
            }

            clientesBorrados = resClientes.ok ? await resClientes.json() : [];
            matafuegosBorrados = resMatafuegos.ok ? await resMatafuegos.json() : [];
            movimientosBorrados = resMovimientos.ok ? await resMovimientos.json() : [];

            actualizarContadores();
            renderizarTabActual();

        } catch (error) {
            console.error("Error al cargar papelera:", error);
            showToast("Error de conexión al cargar la papelera", "error");
        }
    }

    function actualizarContadores() {
        const cLen = clientesBorrados.length;
        const mLen = matafuegosBorrados.length;
        const movLen = movimientosBorrados.length;

        if (countClientes) countClientes.textContent = cLen;
        if (countMatafuegos) countMatafuegos.textContent = mLen;
        if (countMovimientos) countMovimientos.textContent = movLen;

        if (badgeClientes) badgeClientes.textContent = cLen;
        if (badgeMatafuegos) badgeMatafuegos.textContent = mLen;
        if (badgeMovimientos) badgeMovimientos.textContent = movLen;
    }

    // ==========================================
    // 🎨 5. RENDERIZADO DE TABLAS
    // ==========================================
    function renderizarTabActual() {
        const filtro = (searchInput ? searchInput.value : "").trim().toLowerCase();

        if (currentTab === 'clientes') {
            renderizarClientes(filtro);
        } else if (currentTab === 'matafuegos') {
            renderizarMatafuegos(filtro);
        } else if (currentTab === 'movimientos') {
            renderizarMovimientos(filtro);
        }
    }

    function renderizarClientes(filtro = "") {
        if (!tbodyClientes) return;

        const items = clientesBorrados.filter(c => {
            if (!filtro) return true;
            const full = `${c.id} ${c.nombre} ${c.apellido} ${c.dni || ''} ${c.telefono || ''} ${c.email || ''} ${c.direccion || ''}`.toLowerCase();
            return full.includes(filtro);
        });

        if (items.length === 0) {
            tbodyClientes.innerHTML = `
                <tr>
                    <td colspan="8" class="papelera-empty">
                        <i class="fas fa-check-circle"></i>
                        <p>${filtro ? 'No hay clientes que coincidan con la búsqueda' : 'No hay clientes en la papelera de reciclaje'}</p>
                    </td>
                </tr>`;
            return;
        }

        tbodyClientes.innerHTML = items.map(c => `
            <tr>
                <td><strong>#${c.id}</strong></td>
                <td><strong>${c.nombre} ${c.apellido || ''}</strong></td>
                <td>${c.dni || '-'}</td>
                <td>
                    ${c.telefono ? `<div><i class="fas fa-phone-alt"></i> ${c.telefono}</div>` : ''}
                    ${c.email ? `<div style="font-size: 0.82rem; color: var(--text-muted);"><i class="fas fa-envelope"></i> ${c.email}</div>` : ''}
                    ${!c.telefono && !c.email ? '-' : ''}
                </td>
                <td>${c.direccion || '-'}</td>
                <td>${formatearFechaHora(c.eliminado_en)}</td>
                <td>${c.eliminado_por || '-'}</td>
                <td style="text-align: center;">
                    <button class="btn-restaurar" data-tipo="cliente" data-id="${c.id}" data-label="${c.nombre} ${c.apellido || ''}">
                        <i class="fas fa-undo"></i> Restaurar
                    </button>
                </td>
            </tr>
        `).join('');
    }

    function renderizarMatafuegos(filtro = "") {
        if (!tbodyMatafuegos) return;

        const items = matafuegosBorrados.filter(m => {
            if (!filtro) return true;
            const full = `${m.id_matafuego} ${m.marca || ''} ${m.numero_serie || ''} ${m.tipo || ''} ${m.cliente_nombre || ''}`.toLowerCase();
            return full.includes(filtro);
        });

        if (items.length === 0) {
            tbodyMatafuegos.innerHTML = `
                <tr>
                    <td colspan="9" class="papelera-empty">
                        <i class="fas fa-check-circle"></i>
                        <p>${filtro ? 'No hay matafuegos que coincidan con la búsqueda' : 'No hay matafuegos en la papelera de reciclaje'}</p>
                    </td>
                </tr>`;
            return;
        }

        tbodyMatafuegos.innerHTML = items.map(m => {
            const clienteEstadoBadge = m.cliente_activo 
                ? `<span class="badge-status activo"><i class="fas fa-check"></i> Activo</span>`
                : `<span class="badge-status inactivo" title="El cliente está en la papelera. Restaura primero al cliente."><i class="fas fa-exclamation-triangle"></i> En Papelera</span>`;

            return `
            <tr>
                <td><strong>#${m.id_matafuego}</strong></td>
                <td><strong>${m.marca || 'Sin marca'}</strong></td>
                <td>${m.numero_serie || 'S/N'}</td>
                <td>${m.tipo || '-'} ${m.kilos ? `(${m.kilos} kg)` : ''}</td>
                <td>${m.cliente_nombre || 'Sin cliente'}</td>
                <td>${clienteEstadoBadge}</td>
                <td>${formatearFechaHora(m.eliminado_en)}</td>
                <td>${m.eliminado_por || '-'}</td>
                <td style="text-align: center;">
                    <button class="btn-restaurar" data-tipo="matafuego" data-id="${m.id_matafuego}" data-label="${m.marca || 'Equipo'} #${m.numero_serie || m.id_matafuego}" data-cliente-activo="${m.cliente_activo}">
                        <i class="fas fa-undo"></i> Restaurar
                    </button>
                </td>
            </tr>`;
        }).join('');
    }

    function renderizarMovimientos(filtro = "") {
        if (!tbodyMovimientos) return;

        const items = movimientosBorrados.filter(mov => {
            if (!filtro) return true;
            const full = `${mov.id} ${mov.descripcion || ''} ${mov.categoria || ''} ${mov.tipo || ''} ${mov.monto || ''}`.toLowerCase();
            return full.includes(filtro);
        });

        if (items.length === 0) {
            tbodyMovimientos.innerHTML = `
                <tr>
                    <td colspan="9" class="papelera-empty">
                        <i class="fas fa-check-circle"></i>
                        <p>${filtro ? 'No hay movimientos que coincidan con la búsqueda' : 'No hay movimientos en la papelera de reciclaje'}</p>
                    </td>
                </tr>`;
            return;
        }

        tbodyMovimientos.innerHTML = items.map(mov => {
            const isIngreso = mov.tipo === 'ingreso';
            const tipoBadge = isIngreso
                ? `<span class="badge-status ingreso"><i class="fas fa-arrow-up"></i> Ingreso</span>`
                : `<span class="badge-status gasto"><i class="fas fa-arrow-down"></i> Gasto</span>`;

            return `
            <tr>
                <td><strong>#${mov.id}</strong></td>
                <td>${formatearFecha(mov.fecha)}</td>
                <td>${tipoBadge}</td>
                <td>${mov.categoria || '-'}</td>
                <td><strong>${mov.descripcion}</strong></td>
                <td style="font-weight: bold; color: ${isIngreso ? '#10b981' : '#ef4444'};">
                    ${isIngreso ? '+' : '-'}$ ${parseFloat(mov.monto).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </td>
                <td>${formatearFechaHora(mov.modificado_en)}</td>
                <td>${mov.eliminado_por || '-'}</td>
                <td style="text-align: center;">
                    <button class="btn-restaurar" data-tipo="movimiento" data-id="${mov.id}" data-label="${mov.descripcion}">
                        <i class="fas fa-undo"></i> Restaurar
                    </button>
                </td>
            </tr>`;
        }).join('');
    }

    // ==========================================
    // 🔀 6. NAVEGACIÓN ENTRE PESTAÑAS
    // ==========================================
    document.querySelectorAll('.papelera-tab').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
            document.querySelectorAll('.papelera-tab').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            tabBtn.classList.add('active');
            currentTab = tabBtn.dataset.tab;

            const targetContent = document.getElementById(`tab-${currentTab}`);
            if (targetContent) targetContent.classList.add('active');

            if (searchInput) searchInput.value = "";
            renderizarTabActual();
        });
    });

    // ==========================================
    // 🔍 7. BUSCADOR Y REFRESCAR
    // ==========================================
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            renderizarTabActual();
        });
    }

    if (btnRefresh) {
        btnRefresh.addEventListener('click', async () => {
            btnRefresh.querySelector('i').classList.add('fa-spin');
            await cargarTodosLosDatos();
            btnRefresh.querySelector('i').classList.remove('fa-spin');
            showToast("Datos actualizados", "success");
        });
    }

    // ==========================================
    // ♻️ 8. ACCIÓN DE RESTAURACIÓN CON MODAL
    // ==========================================
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-restaurar');
        if (!btn) return;

        const tipo = btn.dataset.tipo;
        const id = btn.dataset.id;
        const label = btn.dataset.label;
        const clienteActivo = btn.dataset.clienteActivo;

        // Validación preventiva en cliente para matafuegos huérfanos
        if (tipo === 'matafuego' && clienteActivo === 'false') {
            alert(`⚠️ No se puede restaurar este matafuego.\n\nEl cliente asignado está actualmente en la papelera.\nDebes ir a la pestaña "Clientes" y restaurar primero al cliente.`);
            return;
        }

        pendingRestore = { tipo, id, label };

        if (modalTitle) modalTitle.textContent = `¿Restaurar ${tipo}?`;
        if (modalDesc) modalDesc.textContent = `¿Estás seguro de restaurar "${label}"? Volverá a estar activo y visible en el sistema.`;
        if (modalConfirm) modalConfirm.classList.remove('hidden');
    });

    if (modalBtnCancel) {
        modalBtnCancel.addEventListener('click', () => {
            if (modalConfirm) modalConfirm.classList.add('hidden');
            pendingRestore = null;
        });
    }

    if (modalBtnConfirm) {
        modalBtnConfirm.addEventListener('click', async () => {
            if (!pendingRestore) return;
            const { tipo, id, label } = pendingRestore;

            modalBtnConfirm.disabled = true;
            modalBtnConfirm.textContent = "Restaurando...";

            let endpoint = "";
            if (tipo === 'cliente') endpoint = `${API_BASE}/api/clientes/papelera/${id}/restaurar/`;
            else if (tipo === 'matafuego') endpoint = `${API_BASE}/api/matafuegos/papelera/${id}/restaurar/`;
            else if (tipo === 'movimiento') endpoint = `${API_BASE}/api/cuenta_corriente/papelera/${id}/restaurar/`;

            try {
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const data = await response.json().catch(() => ({}));

                if (response.ok) {
                    showToast(data.mensaje || `Registro "${label}" restaurado correctamente`, "success");
                    if (modalConfirm) modalConfirm.classList.add('hidden');
                    pendingRestore = null;
                    await cargarTodosLosDatos();
                } else {
                    const errorMsg = data.error || data.detail || "Error al restaurar el registro";
                    alert(`Error: ${errorMsg}`);
                    showToast(errorMsg, "error");
                }
            } catch (error) {
                console.error("Error al restaurar:", error);
                showToast("Error de conexión al restaurar", "error");
            } finally {
                modalBtnConfirm.disabled = false;
                modalBtnConfirm.textContent = "Restaurar";
                if (modalConfirm) modalConfirm.classList.add('hidden');
            }
        });
    }

    // Cerrar modal al hacer clic en el backdrop
    if (modalConfirm) {
        modalConfirm.addEventListener('click', (e) => {
            if (e.target === modalConfirm) {
                modalConfirm.classList.add('hidden');
                pendingRestore = null;
            }
        });
    }

    // Inicializar carga de datos
    cargarTodosLosDatos();
});
