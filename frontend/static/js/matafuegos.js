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
    const btnImprimirLote = document.getElementById("btn-imprimir-lote");
    const btnExportarExcel = document.getElementById("btn-exportar-excel");

    // Lote Set
    let selectedLoteIds = new Set();

    // Referencias del Modal
    const modal = document.getElementById("nuevo-matafuego-modal");
    const cancelBtn = document.getElementById("cancel-btn");
    const form = document.getElementById("nuevo-matafuego-form");
    const modalTitle = modal?.querySelector('h2');
    const modalSubmitBtn = modal?.querySelector('button[type="submit"]');

    // ===============================================
    // 2. CARGAR DATOS INICIALES
    // ===============================================
    async function cargarDatosIniciales() {
        try {
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            const [resClientes, resMatafuegos] = await Promise.all([
                fetch("http://" + window.location.hostname + ":8000/api/clientes/", { headers }),
                fetch("http://" + window.location.hostname + ":8000/api/matafuegos/", { headers })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401) {
                alert("Sesión expirada. Redirigiendo al login.");
                window.location.href = "/login/";
                return;
            }

            if (!resClientes.ok || !resMatafuegos.ok) throw new Error('Error en la API');

            allClientes = await resClientes.json();
            allMatafuegos = await resMatafuegos.json();

            actualizarCards(allMatafuegos);

            // Restaurar búsqueda guardada al iniciar o después de refrescar
            const savedTerm = sessionStorage.getItem('fb_mf_search') || '';
            if (savedTerm) {
                searchInput.value = savedTerm;
                searchPrompt.style.display = 'none';
                const matchingClients = buscarClientes(savedTerm);
                displayClientResults(matchingClients);
                restaurarAcordeon();
            } else {
                if (searchPrompt) searchPrompt.style.display = 'block';
            }

        } catch (error) {
            console.error("Error cargando datos:", error);
            if (searchPrompt) searchPrompt.innerText = "Error de conexión al cargar datos.";
        }
    }

    async function refrescarDatos() {
        await cargarDatosIniciales();
    }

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
    function buscarClientes(term) {
        const q = term.toLowerCase();
        return allClientes.filter(cliente => {
            const fullName = `${cliente.nombre || ''} ${cliente.apellido || ''}`.toLowerCase();
            const dni = (cliente.dni || '').toLowerCase();
            const telefono = (cliente.telefono || '').toLowerCase();
            const id = (cliente.id || '').toString();

            const clientMatafuegos = allMatafuegos.filter(mf => mf.cliente === cliente.id);
            const hasMatchingMatafuego = clientMatafuegos.some(mf =>
                (mf.ubicacion || '').toLowerCase().includes(q) ||
                (mf.numero_serie || '').toLowerCase().includes(q)
            );

            return fullName.includes(q) || dni.includes(q) || telefono.includes(q) ||
                   id.includes(q) || hasMatchingMatafuego;
        });
    }

    searchInput.addEventListener("input", () => {
        const term = searchInput.value.trim();
        sessionStorage.setItem('fb_mf_search', term);

        if (term.length === 0) {
            searchPrompt.style.display = 'block';
            clientResultsContainer.innerHTML = '';
            return;
        }
        searchPrompt.style.display = 'none';
        displayClientResults(buscarClientes(term));
    });

    function restaurarAcordeon() {
        const activeId = sessionStorage.getItem('fb_mf_active_client');
        if (!activeId) return;
        const btn = clientResultsContainer.querySelector(`[data-cliente-id="${activeId}"]`);
        const item = btn?.closest('.client-result-item');
        if (!item) return;
        const details = item.querySelector('.client-matafuegos-details');
        const arrow = item.querySelector('.flecha-cliente');
        if (details) details.classList.remove('hidden');
        if (arrow) arrow.classList.add('open');
    }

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
                    const mfId = mf.id_matafuego;
                    const isChecked = selectedLoteIds.has(mfId.toString()) ? 'checked' : '';
                    const obsIcon = mf.observaciones ? `
                        <div class="obs-tooltip-container">
                            <i class="fas fa-info-circle" style="color: #17a2b8; font-size: 1.2rem;"></i>
                            <span class="obs-tooltip-text">${mf.observaciones}</span>
                        </div>` : '-';
                        
                    // Indicador de "Entregado"
                    const rowOpacity = mf.entregado ? '0.6' : '1';
                    const deliverBtnHtml = mf.entregado
                        ? `<i class="fas fa-check-circle" title="✅ Ya entregado y ${mf.estado_pago || 'Pagado'}" style="color: #28a745; margin-right: 10px; cursor: default;"></i>`
                        : `<i class="fas fa-box action-fast-deliver" data-id="${mfId}" title="📦 Marcar como Entregado" style="color: #17a2b8; margin-right: 10px; cursor: pointer;"></i>`;

                    // Formatear fechas a DD/MM/YYYY si es necesario, o dejar YYYY-MM-DD
                    return `
                        <tr data-matafuego-id="${mfId}" style="opacity: ${rowOpacity};">
                            <td style="text-align: center;"><input type="checkbox" class="lote-checkbox" value="${mfId}" ${isChecked} style="transform: scale(1.2); cursor: pointer;"></td>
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
                            <td style="text-align: center;">${obsIcon}</td>

                            <td class="subtabla-actions">
                                <i class="fas fa-bolt action-fast-reload" data-id="${mfId}" title="⚡ Recarga Rápida (Hoy)" style="color: #ffc107; margin-right: 10px; cursor: pointer;"></i>
                                ${deliverBtnHtml}
                                <i class="fas fa-print action-print" data-id="${mfId}" title="🖨️ Imprimir Etiqueta" style="color: #28a745; margin-right: 10px; cursor: pointer;"></i>
                                <i class="fas fa-pencil-alt action-edit" data-id="${mfId}" title="✏️ Editar (Modal)" style="margin-right: 10px;"></i>
                                <i class="fas fa-trash-alt action-delete" data-id="${mfId}" title="Eliminar"></i>
                            </td>
                        </tr>`;
                }).join('');

                matafuegosHtml = `
                    <table class="subtabla">
                        <thead>
                            <tr>
                                <th style="width: 40px; text-align:center;">Sel.</th>
                                <th>Marca</th><th>Número</th><th>Tipo</th><th>Kilos</th><th>Año Fab.</th>
                                <th>Fecha Carga</th><th>Vto. Carga</th><th>Fecha PH</th><th>Vto. PH</th>
                                <th>Ubicación</th><th>Obs.</th><th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>`;
            } else {
                matafuegosHtml = '<div class="subtabla-empty">Este cliente no tiene matafuegos registrados.</div>';
            }

            // Botones de acción bajo la tabla del cliente
            matafuegosHtml += `
              <div class="subtabla-bottom-actions">
                <button class="btn-exportar-excel-cliente" data-cliente-id="${cliente.id}" title="Exportar matafuegos de este cliente a Excel">
                  <i class="fas fa-file-excel"></i> Exportar Excel
                </button>
                <button class="btn-agregar-mf-a-cliente" data-cliente-id="${cliente.id}">
                  <i class="fas fa-plus"></i> Agregar Matafuego a este Cliente
                </button>
              </div>`;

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

        // 1. Botón "Exportar Excel" por cliente
        const excelClientBtn = e.target.closest('.btn-exportar-excel-cliente');
        if (excelClientBtn) {
            e.stopPropagation();
            descargarExcel(excelClientBtn.dataset.clienteId);
            return;
        }

        // 2. Botón "+ Agregar"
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

        // 3.5 Botón "Imprimir"
        const printButton = e.target.closest('.action-print');
        if (printButton) {
            e.stopPropagation();
            handlePrintMatafuego(printButton.dataset.id);
            return;
        }

        // 3.6 Botones Rápidos
        const fastReloadBtn = e.target.closest('.action-fast-reload');
        if (fastReloadBtn) {
            e.stopPropagation();
            handleFastReload(fastReloadBtn.dataset.id);
            return;
        }

        const fastDeliverBtn = e.target.closest('.action-fast-deliver');
        if (fastDeliverBtn) {
            e.stopPropagation();
            handleFastDeliver(fastDeliverBtn.dataset.id);
            return;
        }

        // 4. Acordeón — abrir/cerrar y guardar cliente activo
        const infoBar = e.target.closest('.client-info-bar');
        if (infoBar) {
            const clientItem = infoBar.closest('.client-result-item');
            const details = clientItem.querySelector('.client-matafuegos-details');
            const arrow = infoBar.querySelector('.flecha-cliente');
            if (details && arrow) {
                const isHidden = details.classList.toggle('hidden');
                arrow.classList.toggle('open', !isHidden);
                // Guardar cliente activo para restaurarlo tras refrescar
                const addBtn = clientItem.querySelector('[data-cliente-id]');
                if (addBtn && !isHidden) {
                    sessionStorage.setItem('fb_mf_active_client', addBtn.dataset.clienteId);
                } else if (isHidden) {
                    sessionStorage.removeItem('fb_mf_active_client');
                }
            }
        }
        // 5. Checkboxes de Lote
        if (e.target.classList.contains('lote-checkbox')) {
            const mfId = e.target.value;
            if (e.target.checked) {
                selectedLoteIds.add(mfId.toString());
            } else {
                selectedLoteIds.delete(mfId.toString());
            }
            // Update button visual state
            if (btnImprimirLote) {
                btnImprimirLote.innerHTML = `<i class="fas fa-print"></i> Imprimir Lote (${selectedLoteIds.size})`;
                btnImprimirLote.style.opacity = selectedLoteIds.size > 0 ? '1' : '0.6';
            }
        }
    });

    if (btnImprimirLote) {
        btnImprimirLote.style.opacity = '0.6';
        btnImprimirLote.addEventListener('click', () => {
            if (selectedLoteIds.size === 0) {
                alert("No has seleccionado ningún matafuego. Marca las casillas 'Sel.' en la tabla.");
                return;
            }
            handlePrintMatafuego(Array.from(selectedLoteIds));
        });
    }

    // Exportar Excel global — descarga todos los matafuegos activos
    if (btnExportarExcel) {
        btnExportarExcel.addEventListener('click', () => descargarExcel(null));
    }

    async function descargarExcel(clienteId) {
        const url = clienteId
            ? `http://${window.location.hostname}:8000/api/matafuegos/exportar-excel/?cliente_id=${clienteId}`
            : `http://${window.location.hostname}:8000/api/matafuegos/exportar-excel/`;
        try {
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) { alert('❌ Error al generar el Excel.'); return; }
            const blob = await response.blob();
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = clienteId ? `matafuegos_cliente_${clienteId}.xlsx` : 'matafuegos_todos.xlsx';
            a.click();
            URL.revokeObjectURL(a.href);
        } catch (e) {
            console.error(e);
            alert('❌ Error de conexión al exportar Excel.');
        }
    }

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

            // Enviar los campos vacíos como null solo si es necesario (ej. numero_serie) 
            // Para el resto, eliminarlos o dejarlos vacíos según la API.
            for (const key in data) { 
                if (data[key] === "") {
                    if (key === "numero_serie") {
                        data[key] = null;
                    } else {
                        delete data[key];
                    }
                }
            }

            // Manejo de checkbox y select explícito
            const prestamoCheck = form.querySelector("#prestamo");
            if (prestamoCheck) {
                data.prestamo = prestamoCheck.checked;
            }
            const entregadoCheck = form.querySelector("#entregado");
            if (entregadoCheck) {
                data.entregado = entregadoCheck.checked;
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
            let url = "http://" + window.location.hostname + ":8000/api/matafuegos/";
            let method = "POST";

            if (editId) {
                url = `http://${window.location.hostname}:8000/api/matafuegos/${editId}/`;
                method = "PUT";
            }

            // Evitar doble-clic desactivando el botón temporalmente
            if (modalSubmitBtn) {
                modalSubmitBtn.disabled = true;
                modalSubmitBtn.textContent = "Guardando...";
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
                    modal.classList.add('hidden');
                    resetModalToCreateMode();
                    await refrescarDatos();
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
            } finally {
                // Restaurar botón en caso de error (si hay recarga de página no importa)
                if (modalSubmitBtn) {
                    modalSubmitBtn.disabled = false;
                    modalSubmitBtn.textContent = editId ? "Guardar Cambios" : "Agregar Matafuego +";
                }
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
        const entregadoCheck = form.querySelector("#entregado");
        if (entregadoCheck) {
            entregadoCheck.checked = mf.entregado === true;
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
        const confirmado = await mostrarConfirmacion(
            "🗑️ Eliminar Matafuego",
            "¿Estás seguro de que querés <strong>eliminar</strong> este matafuego?<br><small>Esta acción realiza un borrado lógico (se puede recuperar).</small>"
        );
        if (!confirmado) return;
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/api/matafuegos/${matafuegoId}/`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` } // 🔐
            });
            if (response.status === 204) {
                alert("✅ Eliminado.");
                await refrescarDatos();
            } else if (response.status === 401) {
                alert("Sesión expirada.");
            } else {
                alert("❌ Error al eliminar.");
            }
        } catch (error) {
            alert("❌ Error de conexión.");
        }
    }

    async function handlePrintMatafuego(matafuegosIds) {
        // Permitir que reciba un solo ID o un Array
        const idsArray = Array.isArray(matafuegosIds) ? matafuegosIds : [matafuegosIds];
        
        if (idsArray.length === 0) return;

        // ✅ Modal personalizado (no puede ser bloqueado por el navegador)
        const incluirLogo = await mostrarConfirmacion(
            "🖨️ Imprimir Etiqueta",
            "¿Deseas incluir el <strong>logotipo de FIREBUSTER</strong> en las etiquetas?"
        );
        
        const currentYear = new Date().getFullYear();
        const years = [currentYear, currentYear+1, currentYear+2, currentYear+3];
        const months = [1,2,3,4,5,6,7,8,9,10,11,12];

        const logoHtml = incluirLogo
            ? `<div class="eti-logo"><span style="font-size:14px;">🧯</span> FIREBUSTER</div>`
            : `<div></div>`;

        let etiquetasHtml = '';
        let qrTexts = [];

        idsArray.forEach((id, index) => {
            const mf = allMatafuegos.find(m => m.id_matafuego == id);
            if (!mf) return;

            let mesVto = -1, anioVto = -1;
            if (mf.vto_carga) {
                anioVto = parseInt(mf.vto_carga.substring(0, 4));
                mesVto  = parseInt(mf.vto_carga.substring(5, 7));
            }

            etiquetasHtml += `
            <div class="eti-page">
                <div class="eti-container">
                    <div class="eti-header">
                        ${logoHtml}
                        <div class="eti-address">Av. San Martín 1234<br>Tel: 0800-FUEGO</div>
                    </div>
                    <div class="eti-body">
                        <div class="eti-left">
                            <div class="eti-title-section">TAREAS</div>
                            <div class="eti-item-row"><div class="eti-circle ${mf.fecha_carga ? 'filled' : ''}"></div> Cargado</div>
                            <div class="eti-item-row"><div class="eti-circle"></div> Controlado</div>
                            <div class="eti-item-row"><div class="eti-circle"></div> Nuevo</div>
                            <div style="height:2mm;"></div>
                            <div class="eti-title-section">TIPO</div>
                            <div class="eti-item-row"><div class="eti-circle ${mf.tipo === 'ABC'  ? 'filled' : ''}"></div> ABC</div>
                            <div class="eti-item-row"><div class="eti-circle ${mf.tipo === 'CO2'  ? 'filled' : ''}"></div> CO2</div>
                            <div class="eti-item-row"><div class="eti-circle ${mf.tipo === 'Agua' ? 'filled' : ''}"></div> Agua</div>
                            <div class="eti-item-row"><div class="eti-circle ${mf.tipo === 'AFFF' ? 'filled' : ''}"></div> AFFF</div>
                        </div>
                        
                        <div class="eti-center">
                            <div class="eti-title-section">VENCIMIENTO</div>
                            <div style="text-align:center;font-weight:bold;margin-bottom:1mm;">AÑO</div>
                            <div class="eti-grid" style="grid-template-columns:repeat(2,1fr);">
                                ${years.map(y => `<div class="eti-item"><div class="eti-circle ${y === anioVto ? 'filled' : ''}"></div> ${y}</div>`).join('')}
                            </div>
                            <div style="text-align:center;font-weight:bold;margin-bottom:1mm;margin-top:2mm;">MES</div>
                            <div class="eti-grid">
                                ${months.map(m => `<div class="eti-item"><div class="eti-circle ${m === mesVto ? 'filled' : ''}"></div> ${m}</div>`).join('')}
                            </div>
                        </div>

                        <div class="eti-right">
                            <div id="qr-${index}" class="eti-qr"></div>
                            <strong>Nº SERIE: ${mf.numero_serie || 'S/N'}</strong>
                            <span>C: ${mf.cliente}</span>
                        </div>
                    </div>
                </div>
            </div>`;

            qrTexts.push({
                index: index,
                text: (mf.numero_serie || mf.id_matafuego).toString().toLowerCase()
            });
        });

        // ✅ CSS embebido directamente (sin depender de archivos externos en la nueva ventana)
        const css = `
            * { box-sizing: border-box; }
            body { margin: 0; padding: 0; background: white; font-family: Arial, Helvetica, sans-serif; color: #000; }
            @page { size: 110mm 70mm; margin: 0; }
            .eti-page { width: 110mm; height: 70mm; padding: 3mm 4mm; page-break-after: always; overflow: hidden; }
            .eti-container { display: flex; flex-direction: column; width: 100%; height: 100%; border: 1px solid #000; padding: 2mm; }
            .eti-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #000; padding-bottom: 1mm; margin-bottom: 2mm; height: 12mm; }
            .eti-logo { font-size: 11px; font-weight: bold; display: flex; align-items: center; gap: 5px; }
            .eti-address { font-size: 7px; text-align: right; max-width: 45mm; }
            .eti-body { display: flex; justify-content: space-between; flex: 1; gap: 2mm; }
            .eti-left { width: 30%; font-size: 7px; display: flex; flex-direction: column; }
            .eti-center { width: 45%; font-size: 7px; display: flex; flex-direction: column; border-left: 1px dashed #ccc; border-right: 1px dashed #ccc; padding: 0 2mm; }
            .eti-right { width: 25%; display: flex; flex-direction: column; align-items: center; text-align: center; }
            .eti-qr { width: 20mm; height: 20mm; margin-bottom: 2mm; }
            .eti-right strong { font-size: 8px; margin-bottom: 1mm; word-break: break-all; display: block; }
            .eti-right span { font-size: 7px; word-break: break-all; }
            .eti-title-section { font-weight: bold; text-align: center; margin-bottom: 1mm; background: #000; color: #fff; font-size: 7px; padding: 1px; }
            .eti-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 1mm; text-align: center; margin-bottom: 2mm; }
            .eti-item { display: flex; flex-direction: column; align-items: center; font-size: 6px; }
            .eti-circle { width: 3mm; height: 3mm; border: 1px solid #000; border-radius: 50%; margin-bottom: 0.5mm; display: inline-block; }
            .eti-circle.filled { background-color: #000; }
            .eti-item-row { display: flex; align-items: center; gap: 2px; margin-bottom: 1px; }
        `;

        // ✅ Abrir ventana nueva — Firefox siempre permite print() desde una ventana abierta por el usuario
        const ventana = window.open('', '_blank', 'width=900,height=600');
        if (!ventana) {
            alert("❌ Firefox bloqueó la ventana emergente.\nPor favor permitilo para este sitio en la barra de dirección.");
            return;
        }

        // Escribir el HTML completo con QRCode.js y auto-print
        ventana.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Etiquetas FIREBUSTER</title>
    <style>${css}</style>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
</head>
<body>
    ${etiquetasHtml}
    <script>
        // Generar QRs y luego imprimir
        const qrTexts = ${JSON.stringify(qrTexts)};
        function generarQRs() {
            qrTexts.forEach(function(item) {
                var el = document.getElementById('qr-' + item.index);
                if (el && typeof QRCode !== 'undefined') {
                    new QRCode(el, {
                        text: item.text,
                        width: 75,
                        height: 75,
                        colorDark: '#000000',
                        colorLight: '#ffffff',
                        correctLevel: QRCode.CorrectLevel.L
                    });
                }
            });
        }
        // Esperar a que QRCode.js esté cargado
        if (typeof QRCode !== 'undefined') {
            generarQRs();
            setTimeout(function() { window.print(); }, 400);
        } else {
            window.onload = function() {
                generarQRs();
                setTimeout(function() { window.print(); }, 400);
            };
        }
    <\/script>
</body>
</html>`);
        ventana.document.close();

        // Limpiar selección de lote
        selectedLoteIds.clear();
        if (btnImprimirLote) {
            btnImprimirLote.innerHTML = `<i class="fas fa-print"></i> Imprimir Lote`;
            btnImprimirLote.style.opacity = '0.6';
        }
        searchInput.dispatchEvent(new Event('input'));
    }

    // ===============================================
    // 6. FUNCIONES DE ACCIÓN RÁPIDA (TALLER)
    // ===============================================
    async function handleFastReload(matafuegoId) {
        const confirmado = await mostrarConfirmacion(
            "⚡ Recarga Rápida",
            "¿Registrar recarga AHORA?<br>Esto actualizará la fecha de carga a <strong>hoy</strong> y el vencimiento a <strong>1 año</strong> automáticamente."
        );
        if (!confirmado) return;
        
        const hoy = new Date();
        const yearCarga = hoy.getFullYear();
        const monthCarga = String(hoy.getMonth() + 1).padStart(2, '0');
        const fechaCargaStr = `${yearCarga}-${monthCarga}-01`;

        // ✅ NO enviamos vto_carga — es un campo calculado (read_only) en el serializer.
        // El backend lo calcula solo a partir de fecha_carga + 1 año.
        try {
            const response = await fetch(`http://${window.location.hostname}:8000/api/matafuegos/${matafuegoId}/`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    fecha_carga: fechaCargaStr
                }),
            });

            if (response.ok) {
                alert("⚡ Matafuego Recargado Exitosamente.");
                await refrescarDatos();
            } else {
                const errorData = await response.json().catch(() => ({}));
                console.error("Error PATCH recarga:", errorData);
                alert("❌ Error al recargar: " + JSON.stringify(errorData));
            }
        } catch (error) {
            console.error(error);
            alert("❌ Error de conexión.");
        }
    }

    async function handleFastDeliver(matafuegoId) {
        const confirmado = await mostrarConfirmacion(
            "📦 Marcar como Entregado",
            "¿Confirmar que el equipo fue <strong>entregado</strong> y marcar como <strong>PAGADO</strong>?"
        );
        if (!confirmado) return;

        try {
            const response = await fetch(`http://${window.location.hostname}:8000/api/matafuegos/${matafuegoId}/`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    entregado: true,
                    estado_pago: "PAGADO"
                }),
            });

            if (response.ok) {
                alert("📦 Registrado como Entregado.");
                await refrescarDatos();
            } else {
                const errorData = await response.json().catch(() => ({}));
                console.error("Error PATCH entregar:", errorData);
                alert("❌ Error al actualizar estado: " + JSON.stringify(errorData));
            }
        } catch (error) {
            console.error(error);
            alert("❌ Error de conexión.");
        }
    }

    // ===============================================
    // 7. MODAL DE CONFIRMACIÓN PERSONALIZADO
    // ===============================================
    function mostrarConfirmacion(titulo, mensaje) {
        return new Promise((resolve) => {
            // Crear overlay
            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed; inset: 0; z-index: 9999;
                background: rgba(0,0,0,0.6);
                display: flex; align-items: center; justify-content: center;
                backdrop-filter: blur(4px);
                animation: fadeIn 0.15s ease;
            `;

            overlay.innerHTML = `
                <div style="
                    background: #1e1e2e; border: 1px solid #444; border-radius: 12px;
                    padding: 28px 32px; max-width: 420px; width: 90%;
                    box-shadow: 0 8px 40px rgba(0,0,0,0.6);
                    animation: slideUp 0.2s ease;
                ">
                    <h3 style="margin: 0 0 12px 0; font-size: 1.1rem; color: #fff;">${titulo}</h3>
                    <p style="margin: 0 0 24px 0; color: #ccc; line-height: 1.5; font-size: 0.95rem;">${mensaje}</p>
                    <div style="display: flex; gap: 12px; justify-content: flex-end;">
                        <button id="confirm-cancel-btn" style="
                            padding: 9px 20px; border-radius: 8px; border: 1px solid #555;
                            background: transparent; color: #aaa; cursor: pointer; font-size: 0.9rem;
                        ">Cancelar</button>
                        <button id="confirm-ok-btn" style="
                            padding: 9px 20px; border-radius: 8px; border: none;
                            background: #e60000; color: #fff; cursor: pointer; font-size: 0.9rem; font-weight: bold;
                        ">Confirmar</button>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);

            overlay.querySelector('#confirm-ok-btn').addEventListener('click', () => {
                document.body.removeChild(overlay);
                resolve(true);
            });
            overlay.querySelector('#confirm-cancel-btn').addEventListener('click', () => {
                document.body.removeChild(overlay);
                resolve(false);
            });
            // Cerrar con Escape
            const onKey = (e) => {
                if (e.key === 'Escape') {
                    document.body.removeChild(overlay);
                    document.removeEventListener('keydown', onKey);
                    resolve(false);
                }
            };
            document.addEventListener('keydown', onKey);
        });
    }
});