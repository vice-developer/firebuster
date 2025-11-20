document.addEventListener("DOMContentLoaded", () => {

    // --- Referencias del DOM ---
    const elIngresos = document.getElementById('ingresosValor');
    const elGastos = document.getElementById('gastosValor');
    const elBalance = document.getElementById('balance');
    const tableBody = document.getElementById('tabla-caja-body');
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
    
    // Datos
    let allTransactions = [];
    const categorias = {
        ingreso: ["Recarga", "Prueba Hidráulica", "Venta", "Servicio", "Otro"],
        gasto: ["Materiales", "Transporte", "Impuestos", "Servicios", "Salarios", "Otro"]
    };

    // --- Inicialización ---
    cargarMovimientos();

    // ===================================
    // 1. LÓGICA DE CARGA
    // ===================================

    async function cargarMovimientos() {
        try {
            const response = await fetch("http://127.0.0.1:8000/api/caja/");
            if (!response.ok) throw new Error('Error al cargar datos');
            
            allTransactions = await response.json();
            aplicarFiltrosGlobales(); // ✅ Usamos la nueva función central

        } catch (error) {
            console.error("Error cargando movimientos:", error);
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Error al cargar datos.</td></tr>';
        }
    }

    // ===================================
    // 2. LÓGICA DE FILTRADO CENTRAL
    // ===================================

    function aplicarFiltrosGlobales() {
        const tabActiva = document.querySelector('.tab.active').dataset.tab;
        const fechaDesde = filtroDesde.value;
        const fechaHasta = filtroHasta.value;

        // 1. Filtrar por Fecha primero
        let transaccionesFiltradas = allTransactions.filter(t => {
            if (fechaDesde && t.fecha < fechaDesde) return false;
            if (fechaHasta && t.fecha > fechaHasta) return false;
            return true;
        });

        // 2. Actualizar Tarjetas (Calculadas sobre el rango de fecha seleccionado, sin importar la pestaña)
        renderizarTarjetas(transaccionesFiltradas);

        // 3. Filtrar por Pestaña (Ingreso/Gasto) para la tabla
        if (tabActiva !== 'todos') {
            transaccionesFiltradas = transaccionesFiltradas.filter(t => t.tipo === tabActiva);
        }

        // 4. Renderizar Tabla
        renderizarTabla(transaccionesFiltradas);
    }

    // Listeners para los filtros de fecha
    filtroDesde.addEventListener('change', aplicarFiltrosGlobales);
    filtroHasta.addEventListener('change', aplicarFiltrosGlobales);

    // Botones rápidos
    btnMesActual.addEventListener('click', () => {
        const date = new Date();
        const y = date.getFullYear();
        const m = date.getMonth();
        const firstDay = new Date(y, m, 1);
        const lastDay = new Date(y, m + 1, 0);
        
        filtroDesde.value = firstDay.toISOString().split('T')[0];
        filtroHasta.value = lastDay.toISOString().split('T')[0];
        aplicarFiltrosGlobales();
    });

    btnMesAnterior.addEventListener('click', () => {
        const date = new Date();
        const y = date.getFullYear();
        const m = date.getMonth() - 1; // Mes anterior
        const firstDay = new Date(y, m, 1);
        const lastDay = new Date(y, m + 1, 0);

        filtroDesde.value = firstDay.toISOString().split('T')[0];
        filtroHasta.value = lastDay.toISOString().split('T')[0];
        aplicarFiltrosGlobales();
    });

    btnVerTodo.addEventListener('click', () => {
        filtroDesde.value = '';
        filtroHasta.value = '';
        aplicarFiltrosGlobales();
    });


    // ===================================
    // 3. RENDERIZADO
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
    // 4. EVENTOS (Tabs, Modal, Form)
    // ===================================

    // Tabs
    tabsContainer.addEventListener('click', (e) => {
        const tabClickeada = e.target.closest('.tab');
        if (!tabClickeada) return;

        tabs.forEach(t => t.classList.remove('active'));
        tabClickeada.classList.add('active');
        
        aplicarFiltrosGlobales(); // ✅ Usamos la función central
    });

    // Botón Imprimir
    if (btnImprimir) {
        btnImprimir.addEventListener('click', () => window.print());
    }

    // Modal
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
        // Fecha de hoy y limitar futuro a 7 días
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

    // Formulario (Crear/Editar)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        data.monto = parseFloat(data.monto);

        const editId = form.dataset.editId;
        let url = "http://127.0.0.1:8000/api/caja/";
        let method = "POST";
        if (editId) {
            url = `http://127.0.0.1:8000/api/caja/${editId}/`;
            method = "PUT";
            data.tipo = tipoSelect.value;
        }

        try {
            const response = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (response.ok) {
                modal.classList.add('hidden');
                cargarMovimientos();
            } else {
                const errorData = await response.json();
                alert(`Error al guardar: ${JSON.stringify(errorData)}`);
            }
        } catch (error) {
            alert(`Error de conexión: ${error}`);
        }
    });

    // Tabla (Editar/Borrar)
    tableBody.addEventListener('click', async (e) => {
        const btnBorrar = e.target.closest('.btn-delete:not(.btn-edit)');
        const btnEdit = e.target.closest('.btn-edit');

        if (btnBorrar) {
            const id = btnBorrar.dataset.id;
            if (!confirm(`¿Estás seguro de que deseas eliminar la transacción ID ${id}?`)) return;

            try {
                const response = await fetch(`http://127.0.0.1:8000/api/caja/${id}/`, { method: "DELETE" });
                if (response.ok) cargarMovimientos();
                else alert("Error al eliminar.");
            } catch (error) { alert(`Error: ${error}`); }
        }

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