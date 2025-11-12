document.addEventListener("DOMContentLoaded", () => {

    // --- Referencias del DOM ---
    const elIngresos = document.getElementById('ingresosValor');
    const elGastos = document.getElementById('gastosValor');
    const elBalance = document.getElementById('balance');
    const tableBody = document.getElementById('tabla-caja-body');
    const tabsContainer = document.querySelector('.tabs');
    const tabs = document.querySelectorAll('.tab');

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
    
    // Datos
    let allTransactions = [];
    const categorias = {
        ingreso: ["Recarga", "Prueba Hidráulica", "Venta", "Servicio", "Otro"],
        gasto: ["Materiales", "Transporte", "Impuestos", "Servicios", "Salarios", "Otro"]
    };

    // --- Inicialización ---
    cargarMovimientos();

    // ===================================
    // 1. LÓGICA DE CARGA Y RENDERIZADO
    // ===================================

    async function cargarMovimientos() {
        try {
            const response = await fetch("http://127.0.0.1:8000/api/caja/");
            if (!response.ok) throw new Error('Error al cargar datos');
            
            allTransactions = await response.json();
            renderizarTodo(); 

        } catch (error) {
            console.error("Error cargando movimientos:", error);
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">Error al cargar datos.</td></tr>';
        }
    }

    function renderizarTodo() {
        const tabActiva = document.querySelector('.tab.active').dataset.tab;
        renderizarTarjetas(allTransactions);
        renderizarTabla(allTransactions, tabActiva);
    }

    // ✅ ESTA FUNCIÓN FALTABA
    function renderizarTarjetas(transacciones) {
        const totalIngresos = transacciones
            .filter(t => t.tipo === 'ingreso')
            .reduce((sum, t) => sum + parseFloat(t.monto), 0);
        
        const totalGastos = transacciones
            .filter(t => t.tipo === 'gasto')
            .reduce((sum, t) => sum + parseFloat(t.monto), 0);

        const balance = totalIngresos - totalGastos;

        // Formateador de moneda (ej. $ 123.456,00)
        const f = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

        elIngresos.textContent = f.format(totalIngresos);
        elGastos.textContent = f.format(totalGastos);
        elBalance.textContent = f.format(balance);

        // Colores del balance
        elBalance.classList.remove('green', 'red');
        if (balance > 0) {
            elBalance.classList.add('green');
        } else if (balance < 0) {
            elBalance.classList.add('red');
        }
    }

    function renderizarTabla(transacciones, filtro) {
        tableBody.innerHTML = ''; 
        const transaccionesFiltradas = transacciones.filter(t => {
            if (filtro === 'todos') return true;
            return t.tipo === filtro;
        });

        if (transaccionesFiltradas.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" class="text-center">No hay transacciones registradas.</td></tr>';
            return;
        }

        transaccionesFiltradas.forEach(t => {
            const esIngreso = t.tipo === 'ingreso';
            // Formatear la fecha que viene como YYYY-MM-DD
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
    // 2. LÓGICA DE EVENTOS (Tabs, Modal, Form)
    // ===================================

    // --- ✅ ESTE LISTENER FALTABA (FILTROS) ---
    tabsContainer.addEventListener('click', (e) => {
        const tabClickeada = e.target.closest('.tab');
        if (!tabClickeada) return;

        tabs.forEach(t => t.classList.remove('active'));
        tabClickeada.classList.add('active');

        renderizarTabla(allTransactions, tabClickeada.dataset.tab);
    });

    // --- ✅ ESTE LISTENER FALTABA (ABRIR MODAL) ---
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
        fechaInput.value = new Date().toISOString().split("T")[0];
        actualizarCategorias(); // Llamar a la función que llena las categorías
        modalTitulo.textContent = "Nueva Transacción";
        modalSubmitBtn.textContent = "Guardar";
    }

    // --- ✅ ESTE LISTENER FALTABA (CAMBIAR TIPO) ---
    tipoSelect.addEventListener('change', actualizarCategorias);

    // --- ✅ ESTA FUNCIÓN FALTABA (LLENAR CATEGORÍAS) ---
    function actualizarCategorias() {
        const tipoActual = tipoSelect.value;
        const listaCategorias = categorias[tipoActual];
        
        categoriaSelect.innerHTML = ''; // Limpiar opciones
        
        listaCategorias.forEach(cat => {
            categoriaSelect.innerHTML += `<option value="${cat}">${cat}</option>`;
        });
    }

    // --- Manejo de FORMULARIO (Crear Y EDITAR) ---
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
            // Volver a añadir el tipo, ya que el select puede estar deshabilitado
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

    // --- Manejo de BORRADO Y EDICIÓN ---
    tableBody.addEventListener('click', async (e) => {
        const btnBorrar = e.target.closest('.btn-delete');
        const btnEdit = e.target.closest('.btn-edit');

        // --- Lógica de Borrado (Soft Delete) ---
        if (btnBorrar && !btnEdit) { 
            const id = btnBorrar.dataset.id;
            if (!confirm(`¿Estás seguro de que deseas eliminar la transacción ID ${id}?`)) {
                return;
            }

            try {
                const response = await fetch(`http://127.0.0.1:8000/api/caja/${id}/`, {
                    method: "DELETE",
                });
                if (response.ok) {
                    cargarMovimientos(); 
                } else {
                    alert("Error al eliminar la transacción.");
                }
            } catch (error) {
                alert(`Error de conexión: ${error}`);
            }
        }

        // --- Lógica de Editar ---
        if (btnEdit) {
            const id = btnEdit.dataset.id;
            handleEditMovimiento(id);
        }
    });

    /**
     * Prepara y abre el modal para "Editar"
     */
    function handleEditMovimiento(id) {
        const mov = allTransactions.find(t => t.id == id);
        if (!mov) {
            alert("Error: No se encontró la transacción.");
            return;
        }

        form.dataset.editId = id;
        modalTitulo.textContent = `Editando Transacción ID ${id}`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        // Rellenar el formulario
        form.querySelector("#fecha").value = mov.fecha;
        form.querySelector("#tipo").value = mov.tipo;
        
        // Actualizar categorías ANTES de setear el valor
        actualizarCategorias(); 
        form.querySelector("#categoria").value = mov.categoria;
        
        form.querySelector("#descripcion").value = mov.descripcion;
        form.querySelector("#monto").value = mov.monto;

        modal.classList.remove("hidden");
    }
});