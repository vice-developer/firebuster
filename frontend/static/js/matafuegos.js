document.addEventListener("DOMContentLoaded", function () {

    // 🔐 1. SEGURIDAD: Obtener Token
    const token = localStorage.getItem("accessToken");
    if (!token) {
        console.warn("No hay token, redirigiendo al login...");
        window.location.href = "/login/";
        return;
    }

    // --- NUEVO: LÓGICA BOTÓN IMPRIMIR ETIQUETAS ---
    const btnImprimir = document.getElementById('btn-imprimir-etiquetas');
    if (btnImprimir) {
        console.log("✅ Botón de Imprimir detectado correctamente en el DOM.");
        btnImprimir.addEventListener('click', (e) => {
            e.preventDefault(); // Evitamos cualquier recarga rara de la página
            console.log("🛎️ Click en el botón imprimir detectado.");

            // Recolectar IDs de todos los checkboxes que estén tildados en cualquier acordeón
            const checkboxesSeleccionados = document.querySelectorAll('.check-imprimir:checked');
            console.log(`🔎 Se encontraron ${checkboxesSeleccionados.length} checkboxes tildados.`);

            const seleccionados = Array.from(checkboxesSeleccionados).map(cb => cb.value);

            if (seleccionados.length === 0) {
                alert('Por favor, seleccioná al menos un matafuego de la lista para imprimir su etiqueta.');
                return;
            }

            // Armar URL con los IDs y abrir el PDF (Apunta al puerto 8000)
            const queryString = seleccionados.map(id => `ids=${id}`).join('&');
            const pdfUrl = `http://127.0.0.1:8000/api/etiquetas/generar-pdf/?${queryString}`;
            
            console.log("🔗 Abriendo URL del PDF: ", pdfUrl);
            
            // Intentar abrir la pestaña
            const nuevaPestana = window.open(pdfUrl, '_blank');
            
            // Si el navegador bloquea el popup, se lo avisamos al usuario
            if (!nuevaPestana || nuevaPestana.closed || typeof nuevaPestana.closed == 'undefined') { 
                alert("⚠️ Tu navegador bloqueó la pestaña emergente. Por favor, habilitá los pop-ups para esta página.");
            }
        });
    } else {
        console.error("❌ ATENCIÓN: No se encontró el botón con ID 'btn-imprimir-etiquetas' en el HTML.");
    }
    // ----------------------------------------------

    function formatearFecha(fecha) {
        if (!fecha || fecha === '---') return '---';
        const parts = fecha.split('-');
        if (parts.length >= 2) {
            const year = parts[0];
            const month = parts[1];
            return `${month}-${year}`; // Retorna MM-YYYY
        }
        return fecha;
    }

    function poblarAnios() {
        const currentYear = new Date().getFullYear();
        const selectAnioCarga = document.getElementById('anio_carga');
        const selectAnioPh = document.getElementById('anio_ph');
        if (!selectAnioCarga || !selectAnioPh) return;

        // Llenar desde Año Actual hacia abajo hasta 1980
        for (let y = currentYear; y >= 1980; y--) {
            const optionCarga = new Option(y, y);
            const optionPh = new Option(y, y);
            selectAnioCarga.add(optionCarga);
            selectAnioPh.add(optionPh);
        }
    }
    poblarAnios();

    // --- Referencias globales
    let allClientes = [];
    let allMatafuegos = [];

    // --- Elementos del DOM
    const searchInput = document.getElementById("search");
    const clientResultsContainer = document.getElementById("client-search-results");
    const searchPrompt = document.getElementById("search-prompt");

    // Referencias del Modal
    const modal = document.getElementById("nuevo-matafuego-modal");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");
    const modalTitle = modal?.querySelector('h2');
    const modalSubmitBtn = modal?.querySelector('button[type="submit"]');

    // ===============================================
    // 🚀 2. CARGAR DATOS INICIALES (CON TOKEN)
    // ===============================================
    async function cargarDatosIniciales() {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            // Pedimos Clientes y Matafuegos en paralelo
            const [resClientes, resMatafuegos] = await Promise.all([
                fetch("http://127.0.0.1:8000/api/clientes/", { headers }),
                fetch("http://127.0.0.1:8000/api/matafuegos/", { headers })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401) {
                alert("Sesión expirada. Redirigiendo al login.");
                window.location.href = "/login/";
                return;
            }

            if (!resClientes.ok || !resMatafuegos.ok) throw new Error('Error en la API');

            allClientes = await resClientes.json();
            allMatafuegos = await resMatafuegos.json();

            // Actualizar las Cards de estadísticas
            actualizarCards(allMatafuegos);

            // Opcional: Mostrar mensaje inicial o lista vacía
            if (searchPrompt) searchPrompt.style.display = 'block';

        } catch (error) {
            console.error("Error cargando datos:", error);
            if (searchPrompt) searchPrompt.innerText = "Error de conexión al cargar datos.";
        }
    }

    // Llamamos a la función al iniciar
    cargarDatosIniciales();

    // ===============================================
    // 3. LÓGICA DE UI (Búsqueda, Acordeón, Cards)
    // ===============================================

    function actualizarCards(matafuegos) {
        let stats = { total: matafuegos.length, vigentes: 0, por_vencer: 0, vencidos: 0 };
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        matafuegos.forEach(mf => {
            let estado = 'vigente';
            const fechas = [];
            if (mf.vto_carga) fechas.push(new Date(mf.vto_carga));
            if (mf.vto_ph) fechas.push(new Date(mf.vto_ph));

            // Si no tiene fechas, sigue vigente. Si tiene, calculamos la peor.
            for (let f of fechas) {
                const diff = (f - hoy) / (1000 * 60 * 60 * 24);
                if (diff < 0) { estado = 'vencido'; break; }
                if (diff <= 60 && estado !== 'vencido') estado = 'por_vencer';
            }

            if (estado === 'vencido') stats.vencidos++;
            else if (estado === 'por_vencer') stats.por_vencer++;
            else stats.vigentes++;
        });

        if (document.querySelector('.card.total p')) document.querySelector('.card.total p').textContent = stats.total;
        if (document.querySelector('.card.vigentes p')) document.querySelector('.card.vigentes p').textContent = stats.vigentes;
        if (document.querySelector('.card.por-vencer p')) document.querySelector('.card.por-vencer p').textContent = stats.por_vencer;
        if (document.querySelector('.card.vencidos p')) document.querySelector('.card.vencidos p').textContent = stats.vencidos;
    }

    // --- BUSCADOR ---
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

            // Buscar si algún matafuego de este cliente coincide por ubicación/patente, nro serie, etc
            const clientMatafuegos = allMatafuegos.filter(mf => mf.cliente === cliente.id);
            const hasMatchingMatafuego = clientMatafuegos.some(mf => {
                const ubicacion = (mf.ubicacion || '').toLowerCase();
                const numeroSerie = (mf.numero_serie || '').toLowerCase();
                return ubicacion.includes(term) || numeroSerie.includes(term);
            });

            return fullName.includes(term) || dni.includes(term) || telefono.includes(term) || id.includes(term) || hasMatchingMatafuego;
        });
        displayClientResults(matchingClients);
    });

    // --- DIBUJAR RESULTADOS (ACORDEÓN) ---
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
                // Construir filas
                const rows = clientMatafuegos.map(mf => {
                    const mfId = mf.id_matafuego || mf.id; // Soporta tanto id como id_matafuego
                    return `
                        <tr data-matafuego-id="${mfId}">
                            <!-- NUEVO: Columna del Checkbox individual (sin estilos en línea para heredar CSS global) -->
                            <td style="text-align: center;" onclick="event.stopPropagation();">
                                <input type="checkbox" class="check-imprimir" value="${mfId}">
                            </td>
                            <td>${mf.marca || '-'}</td> 
                            <td>${mf.numero_serie || '-'}</td> 
                            <td>${mf.tipo || '-'}</td>
                            <td>${mf.kilos || '-'}</td> 
                            <td>${mf.fecha_fabricacion || '-'}</td> 
                            <td>${formatearFecha(mf.fecha_carga)}</td> 
                            <td>${formatearFecha(mf.vto_carga)}</td> 
                            <td>${formatearFecha(mf.fecha_ph)}</td> 
                            <td>${formatearFecha(mf.vto_ph)}</td>
                            <td>${mf.ubicacion || '-'}</td>

                            <td class="subtabla-actions">
                                <i class="fas fa-pencil-alt action-edit" data-id="${mfId}" title="Editar"></i>
                                <i class="fas fa-trash-alt action-delete" data-id="${mfId}" title="Eliminar"></i>
                            </td>
                        </tr>`;
                }).join('');

                matafuegosHtml = `
                    <table class="subtabla">
                        <thead>
                            <tr>
                                <!-- Espacio vacío para alinear los checkboxes -->
                                <th style="width: 40px;"></th>
                                <th>Marca</th><th>Número</th><th>Tipo</th><th>Kilos</th><th>Año Fab.</th>
                                <th>Fecha Carga</th><th>Vto. Carga</th><th>Fecha PH</th><th>Vto. PH</th>
                                <th>Ubicación</th><th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>`;
            } else {
                matafuegosHtml = '<div class="subtabla-empty">Este cliente no tiene matafuegos registrados.</div>';
            }

            // Botón agregar
            matafuegosHtml += `<button class="btn-agregar-mf-a-cliente" data-cliente-id="${cliente.id}">+ Agregar Matafuego a este Cliente</button>`;

            // Item Cliente
            const item = document.createElement('div');
            item.className = 'client-result-item';
            item.innerHTML = `
                <div class="client-info-bar">
                    <div class="client-info">
                        <strong>${cliente.nombre} ${cliente.apellido}</strong>
                        <span>ID: ${cliente.id} | DNI: ${cliente.dni || '-'}</span>
                    </div>
                    <div class="client-actions">
                        <div class="client-mf-count">Cant: ${clientMatafuegos.length}</div>
                        <div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>
                    </div>
                </div>
                <div class="client-matafuegos-details hidden">${matafuegosHtml}</div>
            `;
            clientResultsContainer.appendChild(item);
        });
    }

    // --- DELEGACIÓN DE EVENTOS (Clics en botones y acordeón) ---
    clientResultsContainer.addEventListener('click', (e) => {

        // 1. Botón "+ Agregar"
        const addButton = e.target.closest('.btn-agregar-mf-a-cliente');
        if (addButton && modal) {
            e.stopPropagation();
            const clienteId = addButton.dataset.clienteId;

            resetModalToCreateMode();

            const clienteDropdown = modal.querySelector("#cliente");
            if (clienteDropdown) {
                if (clienteDropdown.options.length <= 1) {
                    clienteDropdown.innerHTML = '<option value="">Seleccione un cliente...</option>'; // Limpiar
                    allClientes.forEach(c => {
                        const option = document.createElement('option');
                        option.value = c.id;
                        option.textContent = `${c.nombre} ${c.apellido}`;
                        clienteDropdown.appendChild(option);
                    });
                }

                clienteDropdown.value = clienteId;
                clienteDropdown.disabled = false;
            }

            modal.classList.remove("hidden");
            return;
        }

        // 2. Botón "Borrar"
        const deleteButton = e.target.closest('.action-delete');
        if (deleteButton) {
            e.stopPropagation();
            handleDeleteMatafuego(deleteButton.dataset.id);
            return;
        }

        // 3. Botón "Editar"
        const editButton = e.target.closest('.action-edit');
        if (editButton && modal) {
            e.stopPropagation();
            handleEditMatafuego(editButton.dataset.id);
            return;
        }

        // 4. Barra del Acordeón (Abrir/Cerrar)
        const infoBar = e.target.closest('.client-info-bar');
        if (infoBar) {
            const clientItem = infoBar.closest('.client-result-item');
            const details = clientItem.querySelector('.client-matafuegos-details');
            const arrow = infoBar.querySelector('.flecha-cliente');
            if (details && arrow) {
                const isHidden = details.classList.toggle('hidden');
                arrow.classList.toggle('open', !isHidden);
            }
        }
    });


    // ===============================================
    // 4. LÓGICA DEL FORMULARIO (CREAR / EDITAR)
    // ===============================================
    if (cancelBtn && modal) {
        cancelBtn.addEventListener("click", () => {
            modal.classList.add("hidden");
            resetModalToCreateMode();
        });
    }

    if (form && modal) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            // Limpieza de vacíos
            for (const key in data) { if (data[key] === "") delete data[key]; }

            // Manejo de checkbox y select explícito
            const prestamoCheck = form.querySelector("#prestamo");
            if (prestamoCheck) {
                data.prestamo = prestamoCheck.checked;
            }

            const selectCliente = form.querySelector("#cliente");
            if (selectCliente && selectCliente.disabled) {
                data.cliente = selectCliente.value;
            }

            // Combinar selectores de Mes y Año en una sola fecha YYYY-MM-DD para el backend
            if (data.mes_carga && data.anio_carga) {
                data.fecha_carga = `${data.anio_carga}-${data.mes_carga}-01`;
            } else {
                delete data.fecha_carga;
            }
            if (data.mes_ph && data.anio_ph) {
                data.fecha_ph = `${data.anio_ph}-${data.mes_ph}-01`;
            } else {
                delete data.fecha_ph;
            }

            // Validar que las fechas no sean futuras
            const anioActual = new Date().getFullYear();
            const mesActual = new Date().getMonth() + 1; // Enero = 0, por lo que sumamos 1

            if (data.mes_carga && data.anio_carga) {
                if (parseInt(data.anio_carga) > anioActual || (parseInt(data.anio_carga) === anioActual && parseInt(data.mes_carga) > mesActual)) {
                    alert("❌ Error: La fecha de Carga no puede ser una fecha futura.");
                    return; // Detener envío
                }
            }
            if (data.mes_ph && data.anio_ph) {
                if (parseInt(data.anio_ph) > anioActual || (parseInt(data.anio_ph) === anioActual && parseInt(data.mes_ph) > mesActual)) {
                    alert("❌ Error: La fecha de PH no puede ser una fecha futura.");
                    return; // Detener envío
                }
            }

            // Limpiar los campos sueltos para no mandarlos al servidor
            delete data.mes_carga;
            delete data.anio_carga;
            delete data.mes_ph;
            delete data.anio_ph;

            const editId = form.dataset.editId;
            let url = "http://127.0.0.1:8000/api/matafuegos/";
            let method = "POST";

            if (editId) {
                url = `http://127.0.0.1:8000/api/matafuegos/${editId}/`;
                method = "PUT";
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
                    alert(editId ? "✅ Matafuego actualizado" : "✅ Matafuego agregado");
                    location.reload();
                } else if (response.status === 401) {
                    alert("Tu sesión ha expirado. Inicia sesión nuevamente.");
                    window.location.href = "/login/";
                } else {
                    const errorData = await response.json();
                    alert(`❌ Error: ${JSON.stringify(errorData)}`);
                }
            } catch (error) {
                console.error("Error de red:", error);
                alert("❌ Error de conexión.");
            }
        });
    }

    // ===============================================
    // 5. FUNCIONES HELPER
    // ===============================================
    function resetModalToCreateMode() {
        if (!form || !modalTitle || !modalSubmitBtn) return;
        form.reset();
        delete form.dataset.editId;
        modalTitle.textContent = "Nuevo Matafuego";
        modalSubmitBtn.textContent = "Agregar Matafuego +";
        const clienteSelect = form.querySelector("#cliente");
        if (clienteSelect) clienteSelect.disabled = false;
    }

    function handleEditMatafuego(matafuegoId) {
        // Soporta buscar tanto por mf.id como por mf.id_matafuego dependiendo de tu API
        const mf = allMatafuegos.find(m => m.id_matafuego == matafuegoId || m.id == matafuegoId);
        if (!mf) { alert("Error: Datos no encontrados."); return; }

        if (!form || !modalTitle) return;
        form.dataset.editId = matafuegoId;
        modalTitle.textContent = `Editando Matafuego (N/S: ${mf.numero_serie})`;
        modalSubmitBtn.textContent = "Guardar Cambios";

        // Separar fechas a mano para llenar los selects
        let mesCarga = '', anioCarga = '', mesPh = '', anioPh = '';
        if (mf.fecha_carga) {
            anioCarga = mf.fecha_carga.substring(0, 4);
            mesCarga = mf.fecha_carga.substring(5, 7);
        }
        if (mf.fecha_ph) {
            anioPh = mf.fecha_ph.substring(0, 4);
            mesPh = mf.fecha_ph.substring(5, 7);
        }

        // Poblar campos
        const map = {
            "#cliente": mf.cliente, "#marca": mf.marca, "#numero_serie": mf.numero_serie,
            "#tipo": mf.tipo, "#kilos": mf.kilos, "#fecha_fabricacion": mf.fecha_fabricacion,
            "#mes_carga": mesCarga, "#anio_carga": anioCarga,
            "#mes_ph": mesPh, "#anio_ph": anioPh,
            "#ubicacion": mf.ubicacion,
            "#estado_pago": mf.estado_pago || "NO PAGO", "#observaciones": mf.observaciones
        };
        for (let sel in map) {
            const input = form.querySelector(sel);
            if (input) input.value = map[sel] || '';
        }

        const prestamoCheck = form.querySelector("#prestamo");
        if (prestamoCheck) {
            prestamoCheck.checked = mf.prestamo === true;
        }

        // Llenar dropdown de clientes si está vacío (importante para que .value funcione)
        const clienteDropdown = form.querySelector("#cliente");
        if (clienteDropdown && clienteDropdown.options.length <= 1) {
            allClientes.forEach(c => {
                const option = document.createElement('option');
                option.value = c.id;
                option.textContent = `${c.nombre} ${c.apellido}`;
                clienteDropdown.appendChild(option);
            });
        }
        if (clienteDropdown) {
            clienteDropdown.value = mf.cliente;
            clienteDropdown.disabled = true; // No cambiar dueño al editar
        }

        modal.classList.remove("hidden");
    }

    async function handleDeleteMatafuego(matafuegoId) {
        if (!confirm('¿Eliminar este matafuego?')) return;
        try {
            const response = await fetch(`http://127.0.0.1:8000/api/matafuegos/${matafuegoId}/`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` } // 🔐
            });
            if (response.status === 204) {
                alert("✅ Eliminado.");
                location.reload();
            } else if (response.status === 401) {
                alert("Sesión expirada.");
            } else {
                alert("❌ Error al eliminar.");
            }
        } catch (error) {
            alert("❌ Error de conexión.");
        }
    }
});