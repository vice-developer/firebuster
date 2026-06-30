document.addEventListener("DOMContentLoaded", () => {

    // 🔐 1. SEGURIDAD: Obtener Token
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    // --- Referencias del DOM ---
    const elIngresos = document.getElementById('ingresosValor');
    const elGastos = document.getElementById('gastosValor');
    const elBalance = document.getElementById('balance');
    
    const tableBody = document.getElementById('tabla-caja-body'); 
    if (!tableBody) {
        console.error("❌ Error: No se encontró la tabla en el HTML.");
        return;
    }

    const tabsContainer = document.querySelector('.tabs');
    const tabs = document.querySelectorAll('.tab');

    // Filtros de Fecha
    const filtroDesde = document.getElementById('filtro-fecha-desde');
    const filtroHasta = document.getElementById('filtro-fecha-hasta');
    const btnMesActual = document.getElementById('btn-mes-actual');
    const btnMesAnterior = document.getElementById('btn-mes-anterior');
    const btnVerTodo = document.getElementById('btn-todo');

    // Referencias del Modal
    const btnNuevo = document.getElementById('btn-nueva-transaccion');
    const btnCancelarModal = document.getElementById('btn-cancelar-modal');
    const modal = document.getElementById('modal-transaccion');
    const form = document.getElementById('form-transaccion');
    const modalTitulo = document.getElementById('modal-titulo');
    const modalSubmitBtn = document.getElementById('btn-guardar-modal');
    const tipoSelect = document.getElementById('tipo');
    const categoriaSelect = document.getElementById('categoria');
    const fechaInput = document.getElementById('fecha');
    const btnImprimir = document.getElementById('btn-imprimir');
    
    // Datos Globales
    let allTransactions = [];
    const categorias = {
        ingreso: ["Recarga", "Prueba Hidráulica", "Venta", "Servicio", "Otro"],
        gasto: ["Materiales", "Transporte", "Impuestos", "Servicios", "Salarios", "Otro"]
    };

    // --- Inicialización ---
    cargarMovimientos();

    // ===================================
    // 🚀 2. LÓGICA DE CARGA (CON TOKEN)
    // ===================================

    async function cargarMovimientos() {
        try {
            // Asegúrate de que esta URL coincida con tu backend/urls.py
            const response = await fetch("http://" + window.location.hostname + ":8000/api/cuenta_corriente/", {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}` // 🔐
                }
            });

            if (response.status === 401) {
                alert("Sesión expirada. Redirigiendo al login.");
                window.location.href = "/login/";
                return;
            }

            if (!response.ok) throw new Error('Error al cargar datos');
            
            allTransactions = await response.json();
            
            // Aplicar filtros iniciales
            aplicarFiltrosGlobales(); 

        } catch (error) {
            console.error("Error cargando movimientos:", error);
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Error de conexión al cargar datos.</td></tr>';
        }
    }

    // ===================================
    // 3. LÓGICA DE FILTRADO CENTRAL
    // ===================================

    function aplicarFiltrosGlobales() {
        const tabActiva = document.querySelector('.tab.active')?.dataset.tab || 'todos';
        const fechaDesde = filtroDesde ? filtroDesde.value : null;
        const fechaHasta = filtroHasta ? filtroHasta.value : null;

        // 1. Filtrar por Fecha primero
        let transaccionesFiltradas = allTransactions.filter(t => {
            if (fechaDesde && t.fecha < fechaDesde) return false;
            if (fechaHasta && t.fecha > fechaHasta) return false;
            return true;
        });

        // 2. Actualizar Tarjetas (Calculadas sobre el rango de fecha)
        renderizarTarjetas(transaccionesFiltradas);

        // 3. Filtrar por Pestaña (Ingreso/Gasto) para la tabla
        if (tabActiva !== 'todos') {
            transaccionesFiltradas = transaccionesFiltradas.filter(t => t.tipo === tabActiva);
        }

        // 4. Renderizar Tabla
        renderizarTabla(transaccionesFiltradas);
    }

    // Listeners de filtros
    if (filtroDesde) filtroDesde.addEventListener('change', aplicarFiltrosGlobales);
    if (filtroHasta) filtroHasta.addEventListener('change', aplicarFiltrosGlobales);

    if (btnMesActual) {
        btnMesActual.addEventListener('click', () => {
            const date = new Date();
            const y = date.getFullYear(), m = date.getMonth();
            filtroDesde.value = new Date(y, m, 1).toISOString().split('T')[0];
            filtroHasta.value = new Date(y, m + 1, 0).toISOString().split('T')[0];
            aplicarFiltrosGlobales();
        });
    }
    if (btnMesAnterior) {
        btnMesAnterior.addEventListener('click', () => {
            const date = new Date();
            const y = date.getFullYear(), m = date.getMonth() - 1;
            filtroDesde.value = new Date(y, m, 1).toISOString().split('T')[0];
            filtroHasta.value = new Date(y, m + 1, 0).toISOString().split('T')[0];
            aplicarFiltrosGlobales();
        });
    }
    if (btnVerTodo) {
        btnVerTodo.addEventListener('click', () => {
            filtroDesde.value = '';
            filtroHasta.value = '';
            aplicarFiltrosGlobales();
        });
    }


    // ===================================
    // 4. RENDERIZADO
    // ===================================

    function renderizarTarjetas(transacciones) {
        const totalIngresos = transacciones
            .filter(t => t.tipo === 'ingreso')
            .reduce((sum, t) => sum + parseFloat(t.monto), 0);
        
        const totalGastos = transacciones
            .filter(t => t.tipo === 'gasto')
            .reduce((sum, t) => sum + parseFloat(t.monto), 0);

        const balance = totalIngresos - totalGastos;

        const f = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

        elIngresos.textContent = f.format(totalIngresos);
        elGastos.textContent = f.format(totalGastos);
        elBalance.textContent = f.format(balance);

        elBalance.classList.remove('green', 'red');
        if (balance > 0) elBalance.classList.add('green');
        else if (balance < 0) elBalance.classList.add('red');
    }

    function renderizarTabla(transacciones) {
        tableBody.innerHTML = ''; 

        if (transacciones.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No hay transacciones en este período.</td></tr>';
            return;
        }

        transacciones.forEach(t => {
            const esIngreso = t.tipo === 'ingreso';
            // Asegurar formato de fecha correcto
            const [year, month, day] = t.fecha.split('-');
            const fechaFormateada = `${day}/${month}/${year}`;

            const fila = `
                <tr>
                    <td>${fechaFormateada}</td>
                    <td class="${esIngreso ? 'tipo-ingreso' : 'tipo-gasto'}">${t.tipo.charAt(0).toUpperCase() + t.tipo.slice(1)}</td>
                    <td>${t.categoria}</td>
                    <td>${t.descripcion}</td>
                    <td class="text-right ${esIngreso ? 'monto-ingreso' : 'monto-gasto'}">
                        ${esIngreso ? '+' : '-'} $ ${parseFloat(t.monto).toLocaleString('es-AR')}
                    </td>
                    <td class="text-right">
                        <button class="btn-delete btn-edit" data-id="${t.id}" title="Editar">
                            <i class="fas fa-pencil-alt"></i>
                        </button>
                        <button class="btn-delete" data-id="${t.id}" title="Eliminar">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += fila;
        });
    }

    // ===================================
    // 5. EVENTOS (Tabs, Modal, Form)
    // ===================================

    // --- Tabs ---
    tabsContainer.addEventListener('click', (e) => {
        const tabClickeada = e.target.closest('.tab');
        if (!tabClickeada) return;

        tabs.forEach(t => t.classList.remove('active'));
        tabClickeada.classList.add('active');

        aplicarFiltrosGlobales();
    });

    // --- Imprimir ---
    if (btnImprimir) {
        btnImprimir.addEventListener('click', () => window.print());
    }

    // --- Modal ---
    btnNuevo.addEventListener('click', () => {
        resetModal();
        modal.classList.remove('hidden');
    });

    btnCancelarModal.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    function resetModal() {
        form.reset();
        delete form.dataset.editId; 
        
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        fechaInput.value = todayStr;
        
        const limitDate = new Date();
        limitDate.setDate(limitDate.getDate() + 7);
        fechaInput.max = limitDate.toISOString().split('T')[0];

        actualizarCategorias();
        modalTitulo.textContent = "Nueva Transacción";
        modalSubmitBtn.textContent = "Guardar";
    }

    tipoSelect.addEventListener('change', actualizarCategorias);

    function actualizarCategorias() {
        const tipoActual = tipoSelect.value;
        const listaCategorias = categorias[tipoActual];
        
        categoriaSelect.innerHTML = ''; 
        listaCategorias.forEach(cat => {
            categoriaSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
        });
    }

    // --- Formulario (Crear/Editar CON TOKEN) ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        data.monto = parseFloat(data.monto);

        const editId = form.dataset.editId;
        let url = "http://" + window.location.hostname + ":8000/api/cuenta_corriente/";
        let method = "POST";
        if (editId) {
            url = `http://${window.location.hostname}:8000/api/cuenta_corriente/${editId}/`;
            method = "PUT";
            data.tipo = tipoSelect.value;
        }

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}` // 🔐
                },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                modal.classList.add('hidden');
                cargarMovimientos();
            } else if (response.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
            } else {
                const errorData = await response.json();
                alert(`Error al guardar: ${JSON.stringify(errorData)}`);
            }
        } catch (error) {
            alert(`Error de conexión: ${error}`);
        }
    });

    // --- Borrado y Edición (CON TOKEN) ---
    tableBody.addEventListener('click', async (e) => {
        const btnBorrar = e.target.closest('.btn-delete:not(.btn-edit)');
        const btnEdit = e.target.closest('.btn-edit');

        // Borrar
        if (btnBorrar) { 
            const id = btnBorrar.dataset.id;
            if (!confirm(`¿Estás seguro de que deseas eliminar la transacción ID ${id}?`)) return;

            try {
                const response = await fetch(`http://${window.location.hostname}:8000/api/cuenta_corriente/${id}/`, {
                    method: "DELETE",
                    headers: { 'Authorization': `Bearer ${token}` } // 🔐
                });
                if (response.ok) {
                    cargarMovimientos(); 
                } else if (response.status === 401) {
                    alert("Sesión expirada.");
                } else {
                    alert("Error al eliminar.");
                }
            } catch (error) { alert(`Error: ${error}`); }
        }

        // Editar
        if (btnEdit) {
            handleEditMovimiento(btnEdit.dataset.id);
        }
    });

    function handleEditMovimiento(id) {
        const mov = allTransactions.find(t => t.id == id);
        if (!mov) return;

        form.dataset.editId = id;
        modalTitulo.textContent = `Editando Transacción ID ${id}`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        form.querySelector("#fecha").value = mov.fecha;
        form.querySelector("#tipo").value = mov.tipo;
        
        actualizarCategorias(); 
        form.querySelector("#categoria").value = mov.categoria;
        form.querySelector("#descripcion").value = mov.descripcion;
        form.querySelector("#monto").value = mov.monto;

        modal.classList.remove("hidden");
    }
});