document.addEventListener('DOMContentLoaded', (event) => {

    // 🔐 1. SEGURIDAD
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    const listContainerWA = document.querySelector('#whatsapp-content .client-list');
    const listContainerEmail = document.querySelector('#email-content .client-list');

    // --- CARGA DE DATOS ---
    async function cargarDatos() {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            const [resClientes, resMatafuegos] = await Promise.all([
                fetch("http://" + window.location.hostname + ":8000/api/clientes/", { headers }),
                fetch("http://" + window.location.hostname + ":8000/api/matafuegos/", { headers })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401) {
                alert("Sesión expirada."); window.location.href = "/login/"; return;
            }
            if (!resClientes.ok || !resMatafuegos.ok) throw new Error("Error API");

            const clientes = await resClientes.json();
            const matafuegos = await resMatafuegos.json();
            renderizarListas(clientes, matafuegos);
        } catch (error) {
            console.error(error);
            const msg = '<div class="text-center" style="padding:20px;color:#999">Error al cargar datos.</div>';
            if (listContainerWA) listContainerWA.innerHTML = msg;
            if (listContainerEmail) listContainerEmail.innerHTML = msg;
        }
    }
    cargarDatos();

    // =========================================================
    // 🎨 RENDERIZADO (MODIFICADO PARA MOSTRAR DATOS)
    // =========================================================
    function renderizarListas(clientes, matafuegos) {
        const mfPorCliente = {};
        matafuegos.forEach(mf => {
            if (!mfPorCliente[mf.cliente]) mfPorCliente[mf.cliente] = [];
            mfPorCliente[mf.cliente].push(mf);
        });

        let htmlWA = '', htmlEmail = '';

        clientes.forEach(cliente => {
            const info = calcularEstadoVencimiento(mfPorCliente[cliente.id] || []);
            if (info.tieneProblemas) {

                // ✅ 1. Generamos HTML específico para WhatsApp (con Teléfono)
                if (cliente.telefono) {
                    htmlWA += construirHTMLCliente(cliente, info, 'wa');
                }

                // ✅ 2. Generamos HTML específico para Email (con Correo)
                if (cliente.email) {
                    htmlEmail += construirHTMLCliente(cliente, info, 'email');
                }
            }
        });

        const vacio = '<div class="text-center" style="padding:20px;color:#999">No hay vencimientos pendientes.</div>';
        if (listContainerWA) listContainerWA.innerHTML = htmlWA || vacio;
        if (listContainerEmail) listContainerEmail.innerHTML = htmlEmail || vacio;

        activarEventosUI();
    }

    function formatearFecha(fecha) {
        if (!fecha || fecha === '---') return '---';
        const [year, month, day] = fecha.split('-');
        return `${day}/${month}/${year}`;
    }

    function calcularEstadoVencimiento(matafuegos) {
        const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
        let vC = 0, pvC = 0, dataStatus = [], lista = [];
        let cV = false, cPV = false, phV = false, phPV = false;

        matafuegos.forEach(mf => {
            let prob = null, tipo = '', clase = '';
            let isCV = false, isCPV = false, isPhV = false, isPhPV = false;
            
            if (mf.vto_carga) {
                const diff = (new Date(mf.vto_carga) - hoy) / 86400000;
                if (diff < 0) { prob = 'Vencido'; tipo = 'Carga'; clase = 'status-vencido'; cV = true; isCV = true; }
                else if (diff <= 30) { prob = 'Por Vencer'; tipo = 'Carga'; clase = 'status-por-vencer'; cPV = true; isCPV = true; }
            }
            if (mf.vto_ph) {
                const diff = (new Date(mf.vto_ph) - hoy) / 86400000;
                if (diff < 0) {
                    prob = prob ? prob + ' / Vencido' : 'Vencido';
                    tipo = tipo ? tipo + ' / PH' : 'PH';
                    clase = 'status-vencido';
                    phV = true;
                    isPhV = true;
                }
                else if (diff <= 30) {
                    if (!prob || prob === 'Por Vencer') { // Solo si no es Vencido ya
                        prob = 'Por Vencer'; tipo = tipo ? tipo + ' / PH' : 'PH'; clase = 'status-por-vencer';
                    }
                    phPV = true;
                    isPhPV = true;
                }
            }

            if (prob) {
                if (clase.includes('status-vencido')) vC++; else pvC++;
                
                // Generar un data-status individual para esta fila específica
                let rowDataStatusArr = [];
                if (isCV) rowDataStatusArr.push('carga-vencido');
                if (isCPV) rowDataStatusArr.push('carga-por-vencer');
                if (isPhV) rowDataStatusArr.push('ph-vencido');
                if (isPhPV) rowDataStatusArr.push('ph-por-vencer');

                lista.push({ ...mf, estado_texto: `${tipo} ${prob}`, clase_estado: clase, dt_status: rowDataStatusArr.join(' ') });
            }
        });

        if (cV) dataStatus.push('carga-vencido');
        if (cPV) dataStatus.push('carga-por-vencer');
        if (phV) dataStatus.push('ph-vencido');
        if (phPV) dataStatus.push('ph-por-vencer');

        return { tieneProblemas: (vC > 0 || pvC > 0), vencidosCount: vC, porVencerCount: pvC, dataStatus: dataStatus.join(' '), lista };
    }

    // ✅ MODIFICADO: Acepta 'tipo' para mostrar el dato correcto
    function construirHTMLCliente(cliente, info, tipo) {
        const filas = info.lista.map(mf => `
            <tr data-estado="${mf.estado_texto}" data-status="${mf.dt_status}">
                <td>${mf.marca || '-'}</td><td>${mf.numero_serie || '-'}</td><td>${mf.tipo || '-'}</td>
                <td>${formatearFecha(mf.vto_carga)}</td><td>${formatearFecha(mf.vto_ph)}</td><td>${mf.ubicacion || '-'}</td>
                <td><strong class="${mf.clase_estado}">${mf.estado_texto}</strong></td>
            </tr>`).join('');

        let badges = '';
        if (info.vencidosCount > 0) badges += `<div class="status-count status-vencido" title="Vencidos">${info.vencidosCount}</div>`;
        if (info.porVencerCount > 0) badges += `<div class="status-count status-por-vencer" title="Por Vencer">${info.porVencerCount}</div>`;

        // Definir qué dato mostrar y el nombre del input
        let contactoMostrar = "Sin registro";
        let inputName = "";

        if (tipo === 'wa') {
            contactoMostrar = cliente.telefono ? `<i class="fab fa-whatsapp"></i> ${cliente.telefono}` : "Sin teléfono";
            inputName = "cliente_wa";
        } else {
            contactoMostrar = cliente.email ? `<i class="fas fa-envelope"></i> ${cliente.email}` : "Sin email";
            inputName = "cliente_email";
        }

        return `
        <div class="client-item" data-status="${info.dataStatus}">
            <div class="client-info-bar">
                <label class="client-checkbox-label">
                    <input type="checkbox" name="${inputName}" value="${cliente.id}">
                    <div class="client-info">
                        <span class="client-name">${cliente.nombre} ${cliente.apellido}</span>
                        <span class="client-contact" style="margin-left:10px; color:#aaa; font-size:0.9em;">
                            ${contactoMostrar}
                        </span>
                    </div>
                </label>
                <div class="client-actions">${badges}<div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div></div>
            </div>
            <div class="client-matafuegos-details hidden"><table class="subtabla"><thead><tr><th>Marca</th><th>Nro</th><th>Tipo</th><th>Vto. Carga</th><th>Vto. PH</th><th>Ubic.</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table></div>
        </div>`;
    }

    // =========================================================
    // INTERFAZ (Acordeón, Filtros) - SIN CAMBIOS
    // =========================================================
    function activarEventosUI() {
        document.querySelectorAll('.client-list').forEach(list => {
            const newList = list.cloneNode(true);
            list.parentNode.replaceChild(newList, list);
            newList.addEventListener('click', (e) => {
                if (e.target.closest('.client-checkbox-label')) return;
                const bar = e.target.closest('.client-info-bar');
                if (bar) {
                    e.preventDefault();
                    const item = bar.closest('.client-item');
                    const det = item.querySelector('.client-matafuegos-details');
                    const arr = item.querySelector('.flecha-cliente');
                    if (det) det.classList.toggle('hidden');
                    if (arr) arr.classList.toggle('open');
                    newList.querySelectorAll('.client-item').forEach(sib => {
                        if (sib !== item) {
                            sib.querySelector('.client-matafuegos-details')?.classList.add('hidden');
                            sib.querySelector('.flecha-cliente')?.classList.remove('open');
                        }
                    });
                }
            });
        });
        setupFiltersAndSelectAll();
    }

    function setupFiltersAndSelectAll() {
        document.querySelectorAll('.select-all-btn').forEach(btn => {
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            newBtn.addEventListener('click', function () {
                const container = this.closest('.client-list-container');
                const checkboxes = container.querySelectorAll('.client-item:not([style*="display: none"]) input[type="checkbox"]');
                const allChecked = [...checkboxes].every(c => c.checked);
                checkboxes.forEach(c => c.checked = !allChecked);
                this.textContent = !allChecked ? 'Deseleccionar todos' : 'Seleccionar todos';
            });
        });

        document.querySelectorAll('.filter-popup input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', function () {
                const val = this.value;
                const pane = this.closest('.tab-pane');
                const items = pane.querySelectorAll('.client-item');
                
                items.forEach(item => {
                    const status = item.getAttribute('data-status');
                    const matchClient = (val === 'todos' || status.includes(val));
                    
                    if (!matchClient) {
                        item.style.display = 'none';
                    } else {
                        // Filtrar específicamente cada fila del matafuego
                        let visibleRows = 0;
                        const rows = item.querySelectorAll('.subtabla tbody tr');
                        rows.forEach(row => {
                            const rowStatus = row.getAttribute('data-status') || "";
                            const matchRow = (val === 'todos' || rowStatus.includes(val));
                            row.style.display = matchRow ? '' : 'none';
                            if (matchRow) visibleRows++;
                        });
                        
                        // Si el cliente hizo match en el general, pero se quedó sin filas compatibles (raro, pero como seguro final), se oculta
                        item.style.display = visibleRows > 0 ? 'block' : 'none';
                    }
                });
                this.closest('.filter-popup').style.display = 'none';
            });
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            newBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const popup = newBtn.closest('.client-list-header').querySelector('.filter-popup');
                document.querySelectorAll('.filter-popup').forEach(p => p.style.display = 'none');
                popup.style.display = popup.style.display === 'block' ? 'none' : 'block';
            });
        });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.filter-popup') && !e.target.closest('.filter-btn')) {
            document.querySelectorAll('.filter-popup').forEach(p => p.style.display = 'none');
        }
    });

    // Se eliminó la lógica manual de plantillas porque ahora siempre es Inteligente.

    function generarResumenDesdeHTML(clientItem) {
        let c = { cV: 0, cPV: 0, phV: 0, phPV: 0 };
        const filas = clientItem.querySelectorAll('.subtabla tbody tr');
        filas.forEach(row => {
            // ✅ IGNORAR FILTROS OCULTOS EN EL MENSAJE!!
            if (row.style.display === 'none') return; 
            
            const dtStatus = row.getAttribute('data-status') || "";
            if (dtStatus.includes('carga-vencido')) c.cV++;
            if (dtStatus.includes('carga-por-vencer')) c.cPV++;
            if (dtStatus.includes('ph-vencido')) c.phV++;
            if (dtStatus.includes('ph-por-vencer')) c.phPV++;
        });

        let líneas = [];
        if (c.cV > 0) líneas.push(`- Carga Vencida: ${c.cV}`);
        if (c.cPV > 0) líneas.push(`- Carga Por Vencer: ${c.cPV}`);
        if (c.phV > 0) líneas.push(`- PH Vencida: ${c.phV}`);
        if (c.phPV > 0) líneas.push(`- PH Por Vencer: ${c.phPV}`);

        if (líneas.length === 0) return "Sus equipos se encuentran al día.";
        return "Le informamos el estado de sus equipos:\n" + líneas.join('\n');
    }

    // --- ENVÍO WHATSAPP (BACKEND API) ---
    const formWA = document.getElementById('form-whatsapp');
    if (formWA) {
        formWA.addEventListener('submit', async (e) => {
            e.preventDefault();

            const checked = formWA.querySelectorAll('.client-item input:checked');
            if (checked.length === 0) return alert("Selecciona destinatarios.");

            const btnSubmit = formWA.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Generando y Enviando...";

            try {
                let enviados = 0;
                let errores = 0;

                for (const cb of checked) {
                    const item = cb.closest('.client-item');
                    const nombre = item.querySelector('.client-name').textContent.trim();
                    const clienteId = cb.value;

                    const detalle = generarResumenDesdeHTML(item);
                    const mensajeFinal = `Estimado ${nombre},\n\n${detalle}\n\nSaludos,\n*Firebuster*.`;

                    const res = await fetch("http://" + window.location.hostname + ":8000/api/comunicaciones/", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            cliente: clienteId,
                            canal: 'whatsapp',
                            asunto: 'Aviso de Vencimientos',
                            mensaje: mensajeFinal
                        })
                    });

                    if (res.ok) enviados++;
                    else errores++;
                }
                alert(`Proceso finalizado.\n✔️ Enviados: ${enviados}\n❌ Errores: ${errores}`);
            } catch (error) {
                console.error(error);
                alert("Error de conexión.");
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Enviar Informe Inteligente";
            }
        });
    }

    // --- ENVÍO EMAIL (BACKEND API) ---
    const formEmail = document.getElementById('form-email');
    if (formEmail) {
        formEmail.addEventListener('submit', async (e) => {
            e.preventDefault();

            const checked = formEmail.querySelectorAll('.client-item input:checked');
            if (checked.length === 0) return alert("Selecciona destinatarios.");

            const btnSubmit = formEmail.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Generando y Enviando...";

            try {
                let enviados = 0;
                let errores = 0;

                for (const cb of checked) {
                    const item = cb.closest('.client-item');
                    const nombre = item.querySelector('.client-name').textContent.trim();
                    const clienteId = cb.value;

                    const detalle = generarResumenDesdeHTML(item);
                    const mensajeFinal = `Estimado ${nombre},\n\n${detalle}\n\nSaludos,\nFirebuster.`;

                    const res = await fetch("http://" + window.location.hostname + ":8000/api/comunicaciones/", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            cliente: clienteId,
                            canal: 'email',
                            asunto: "Resumen de Vencimientos - Firebuster",
                            mensaje: mensajeFinal
                        })
                    });

                    if (res.ok) enviados++;
                    else errores++;
                }
                alert(`Proceso finalizado.\n✔️ Enviados: ${enviados}\n❌ Errores: ${errores}`);
            } catch (error) {
                console.error(error);
                alert("Error de conexión.");
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Enviar Informe Inteligente";
            }
        });
    }

    // --- TABS LOGIC ---
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-pane');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const targetId = tab.getAttribute('data-tab') + '-content';
            panes.forEach(p => {
                p.classList.remove('active');
                p.style.display = 'none';
                if (p.id !== targetId) {
                    p.querySelectorAll('.client-item').forEach(i => i.style.display = 'block');
                    p.querySelectorAll('.filter-popup').forEach(fp => fp.style.display = 'none');
                }
            });
            const targetPane = document.getElementById(targetId);
            if (targetPane) {
                targetPane.classList.add('active');
                targetPane.style.display = 'block';
            }
            // Cargar pendientes al abrir ese tab
            if (tab.getAttribute('data-tab') === 'pendientes') {
                cargarPendientes();
            }
        });
    });

    // =========================================================
    // 🕐 TAB PENDIENTES — Mensajes en espera de envío
    // =========================================================
    const API_BASE = "http://" + window.location.hostname + ":8000";
    const pendientesList = document.getElementById('pendientes-list');
    const badgePendientes = document.getElementById('badge-pendientes');

    async function cargarPendientes() {
        if (!pendientesList) return;
        pendientesList.innerHTML = '<div style="text-align:center; padding:30px; color:var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> Cargando...</div>';

        try {
            const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.status === 401) { window.location.href = '/login/'; return; }
            const pendientes = res.ok ? await res.json() : [];

            // Actualizar badge
            if (badgePendientes) {
                if (pendientes.length > 0) {
                    badgePendientes.textContent = pendientes.length;
                    badgePendientes.style.display = 'inline-block';
                } else {
                    badgePendientes.style.display = 'none';
                }
            }

            if (pendientes.length === 0) {
                pendientesList.innerHTML = `
                    <div style="text-align:center; padding:40px; color:var(--text-muted);">
                        <i class="fas fa-check-circle" style="font-size:2.5rem; color:#10b981; margin-bottom:12px; display:block;"></i>
                        No hay mensajes pendientes de envío.
                    </div>`;
                return;
            }

            const canalIcon = { whatsapp: 'fa-brands fa-whatsapp', email: 'fa-solid fa-envelope' };
            const canalColor = { whatsapp: '#25d366', email: '#4a9eff' };
            const canalLabel = { whatsapp: 'WhatsApp', email: 'Email' };

            pendientesList.innerHTML = pendientes.map(p => `
                <div class="pendiente-card" data-id="${p.id}" style="
                    background: var(--bg-secondary);
                    border: 1px solid var(--border-color);
                    border-left: 4px solid ${canalColor[p.canal] || '#f59e0b'};
                    border-radius: 8px;
                    padding: 16px 20px;
                    margin-bottom: 12px;
                    display: flex;
                    align-items: flex-start;
                    gap: 14px;
                ">
                    <i class="${canalIcon[p.canal] || 'fas fa-message'}" style="font-size:1.6rem; color:${canalColor[p.canal]}; margin-top:2px; flex-shrink:0;"></i>
                    <div style="flex:1; min-width:0;">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
                            <strong style="color:var(--text-main);">${p.cliente_nombre || 'Cliente #' + p.cliente}</strong>
                            <span style="font-size:11px; background:${canalColor[p.canal]}22; color:${canalColor[p.canal]}; border:1px solid ${canalColor[p.canal]}44; border-radius:20px; padding:1px 8px;">${canalLabel[p.canal] || p.canal}</span>
                        </div>
                        <div style="font-size:13px; color:var(--text-muted); margin-bottom:6px;">
                            <i class="fas fa-tag" style="margin-right:4px;"></i>${p.asunto || 'Sin asunto'}
                        </div>
                        <div style="font-size:12px; white-space:pre-line; color:var(--text-main); background:var(--bg-main); border-radius:6px; padding:8px 10px; max-height:80px; overflow-y:auto;">
                            ${p.mensaje || ''}
                        </div>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:8px; flex-shrink:0;">
                        <button class="btn-enviar-pendiente" data-id="${p.id}" style="
                            background: #10b981; color: #fff; border: none;
                            border-radius: 6px; padding: 7px 14px; cursor: pointer;
                            font-size: 13px; font-weight: 600; display:flex; align-items:center; gap:6px;
                        ">
                            <i class="fas fa-paper-plane"></i> Enviar
                        </button>
                        <button class="btn-descartar-pendiente" data-id="${p.id}" style="
                            background: transparent; color: var(--text-muted); border: 1px solid var(--border-color);
                            border-radius: 6px; padding: 7px 14px; cursor: pointer;
                            font-size: 13px; display:flex; align-items:center; gap:6px;
                        ">
                            <i class="fas fa-times"></i> Descartar
                        </button>
                    </div>
                </div>
            `).join('');

            // Eventos de los botones
            pendientesList.querySelectorAll('.btn-enviar-pendiente').forEach(btn => {
                btn.addEventListener('click', () => accionPendiente(btn.dataset.id, 'enviar', btn));
            });
            pendientesList.querySelectorAll('.btn-descartar-pendiente').forEach(btn => {
                btn.addEventListener('click', () => accionPendiente(btn.dataset.id, 'descartar', btn));
            });

        } catch (e) {
            console.error('Error al cargar pendientes:', e);
            pendientesList.innerHTML = '<div style="text-align:center; padding:30px; color:#ef4444;">Error de conexión al cargar pendientes.</div>';
        }
    }

    async function accionPendiente(id, accion, btn) {
        const card = btn.closest('.pendiente-card');
        const esBorrar = accion === 'descartar';
        const confirmMsg = esBorrar
            ? '¿Descartás este mensaje? Se eliminará sin enviarse.'
            : '¿Enviás este mensaje al cliente ahora?';
        if (!confirm(confirmMsg)) return;

        btn.disabled = true;
        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${esBorrar ? 'Descartando...' : 'Enviando...'}`;

        try {
            const url = esBorrar
                ? `${API_BASE}/api/comunicaciones/pendientes/${id}/descartar/`
                : `${API_BASE}/api/comunicaciones/pendientes/${id}/enviar/`;
            const method = esBorrar ? 'DELETE' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
            });
            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                card.style.transition = 'opacity 0.3s';
                card.style.opacity = '0';
                setTimeout(() => { card.remove(); cargarPendientes(); }, 300);
            } else {
                alert(`Error: ${data.error || 'No se pudo completar la acción.'}`);
                btn.disabled = false;
                btn.innerHTML = esBorrar ? '<i class="fas fa-times"></i> Descartar' : '<i class="fas fa-paper-plane"></i> Enviar';
            }
        } catch (e) {
            alert('Error de conexión.');
            btn.disabled = false;
        }
    }

    // Cargar badge de pendientes al iniciar (sin abrir el tab)
    (async () => {
        try {
            const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (badgePendientes && data.length > 0) {
                    badgePendientes.textContent = data.length;
                    badgePendientes.style.display = 'inline-block';
                }
            }
        } catch (e) { /* silencioso */ }
    })();

});