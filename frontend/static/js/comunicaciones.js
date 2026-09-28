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
    // TAB PENDIENTES - Mensajes listos para enviar
    // =========================================================
    const API_BASE = "http://" + window.location.hostname + ":8000";
    const pendientesList = document.getElementById('pendientes-list');
    const badgePendientes = document.getElementById('badge-pendientes');

    function actualizarBadge(count) {
        if (!badgePendientes) return;
        badgePendientes.textContent = count;
        badgePendientes.style.display = count > 0 ? 'inline-flex' : 'none';
    }

    async function cargarPendientes(keepOpenClienteId) {
        if (!pendientesList) return;
        pendientesList.innerHTML = '<div class="text-center" style="padding:20px;color:#999"><i class="fas fa-spinner fa-spin"></i> Cargando...</div>';
        try {
            const res = await fetch(API_BASE + '/api/comunicaciones/pendientes/', { headers: { 'Authorization': 'Bearer ' + token } });
            if (res.status === 401) { window.location.href = '/login/'; return; }
            const pendientes = res.ok ? await res.json() : [];

            // Actualizar badge con el total real de mensajes
            actualizarBadge(pendientes.length);

            if (pendientes.length === 0) {
                pendientesList.innerHTML = '<div class="text-center" style="padding:20px;color:#999">No hay mensajes pendientes de envío.</div>';
                return;
            }

            // ---- Agrupar por cliente: { clienteId -> { id, nombre, canales: [{id, canal, asunto, mensaje}] } }
            const grupos = {};
            pendientes.forEach(function(p) {
                const cid = p.cliente;
                if (!grupos[cid]) {
                    grupos[cid] = { id: cid, nombre: p.cliente_nombre || 'Cliente #' + cid, canales: [] };
                }
                grupos[cid].canales.push(p);
            });

            const canalIcon  = { whatsapp: 'fab fa-whatsapp', email: 'fas fa-envelope' };
            const canalLabel = { whatsapp: 'WhatsApp', email: 'Email' };

            pendientesList.innerHTML = Object.values(grupos).map(function(g) {
                // Resumen de canales únicos para el cliente
                const canalesUnicos = [...new Set(g.canales.map(function(p) { return p.canal; }))];
                const canalBadges = canalesUnicos.map(function(c) {
                    const cant = g.canales.filter(function(p) { return p.canal === c; }).length;
                    return '<span style="display:inline-flex;align-items:center;gap:5px;margin-right:10px;font-size:0.85em;color:var(--text-muted);">'
                        + '<i class="' + (canalIcon[c] || 'fas fa-message') + '"></i> '
                        + (canalLabel[c] || c) + (cant > 1 ? ' (' + cant + ')' : '')
                        + '</span>';
                }).join('');

                // Agrupar canales por mensaje (un bloque por cada notificación/matafuego)
                const notificaciones = {};
                g.canales.forEach(function(p) {
                    const key = p.mensaje || ('msg_' + p.id);
                    if (!notificaciones[key]) {
                        notificaciones[key] = { asunto: p.asunto || '', mensaje: p.mensaje || '', items: [] };
                    }
                    notificaciones[key].items.push(p);
                });

                const notifsHtml = Object.values(notificaciones).map(function(notif, idx) {
                    const btnsEnviar = notif.items.map(function(p) {
                        return '<button class="btn-enviar-pendiente btn btn-primary" data-id="' + p.id + '" style="font-size:12px;padding:6px 14px;display:inline-flex;align-items:center;gap:6px;">'
                            + '<i class="' + (canalIcon[p.canal] || 'fas fa-paper-plane') + '"></i> Enviar ' + (canalLabel[p.canal] || p.canal)
                            + '</button>';
                    }).join('');

                    const btnsDescartar = notif.items.map(function(p) {
                        return '<button class="btn-descartar-pendiente btn btn-secondary" data-id="' + p.id + '" style="font-size:12px;padding:6px 14px;display:inline-flex;align-items:center;gap:6px;">'
                            + '<i class="fas fa-times"></i> Descartar ' + (canalLabel[p.canal] || p.canal)
                            + '</button>';
                    }).join('');

                    const separador = idx > 0 ? '<hr style="border:0;border-top:1px dashed var(--border-color);margin:14px 0;">' : '';

                    return separador
                        + '<div class="notif-bloque" style="margin-bottom:8px;">'
                        +   '<div style="padding:4px 0 6px;color:var(--text-muted);font-size:13px;display:flex;align-items:center;gap:6px;">'
                        +     '<i class="fas fa-tag"></i> <strong>' + (notif.asunto || 'Aviso de retiro') + '</strong>'
                        +   '</div>'
                        +   '<div style="white-space:pre-line;font-size:13px;color:var(--text-main);background:var(--bg-main);border-radius:6px;padding:10px 12px;margin-bottom:10px;border:1px solid var(--border-color);">'
                        +     notif.mensaje
                        +   '</div>'
                        +   '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">'
                        +     btnsEnviar
                        +     btnsDescartar
                        +   '</div>'
                        + '</div>';
                }).join('');

                return '<div class="client-item" data-cliente-id="' + g.id + '">'
                    + '<div class="client-info-bar">'
                    +   '<div class="client-info" style="flex:1;">'
                    +     '<span class="client-name">' + g.nombre + '</span>'
                    +     '<span class="client-contact" style="margin-left:12px;">' + canalBadges + '</span>'
                    +   '</div>'
                    +   '<div class="client-actions">'
                    +     '<div class="status-count status-por-vencer" title="Mensajes listos">' + g.canales.length + '</div>'
                    +     '<div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>'
                    +   '</div>'
                    + '</div>'
                    + '<div class="client-matafuegos-details hidden">'
                    +   notifsHtml
                    + '</div>'
                    + '</div>';
            }).join('');

            // Acordeon
            pendientesList.querySelectorAll('.client-info-bar').forEach(function(bar) {
                bar.addEventListener('click', function(e) {
                    if (e.target.closest('button')) return;
                    const item = bar.closest('.client-item');
                    const det  = item.querySelector('.client-matafuegos-details');
                    const arr  = item.querySelector('.flecha-cliente');
                    if (det) det.classList.toggle('hidden');
                    if (arr) arr.classList.toggle('open');
                    pendientesList.querySelectorAll('.client-item').forEach(function(sib) {
                        if (sib !== item) {
                            const d = sib.querySelector('.client-matafuegos-details');
                            const a = sib.querySelector('.flecha-cliente');
                            if (d) d.classList.add('hidden');
                            if (a) a.classList.remove('open');
                        }
                    });
                });
            });

            // Si se solicitó mantener abierto un cliente tras acción parcial
            if (keepOpenClienteId) {
                const openItem = pendientesList.querySelector('.client-item[data-cliente-id="' + keepOpenClienteId + '"]');
                if (openItem) {
                    const det = openItem.querySelector('.client-matafuegos-details');
                    const arr = openItem.querySelector('.flecha-cliente');
                    if (det) det.classList.remove('hidden');
                    if (arr) arr.classList.add('open');
                }
            }

            pendientesList.querySelectorAll('.btn-enviar-pendiente').forEach(function(btn) {
                btn.addEventListener('click', function(e) { e.stopPropagation(); accionPendiente(btn.dataset.id, 'enviar', btn); });
            });
            pendientesList.querySelectorAll('.btn-descartar-pendiente').forEach(function(btn) {
                btn.addEventListener('click', function(e) { e.stopPropagation(); accionPendiente(btn.dataset.id, 'descartar', btn); });
            });

        } catch (e) {
            console.error(e);
            pendientesList.innerHTML = '<div class="text-center" style="padding:20px;color:#ef4444;">Error de conexión.</div>';
        }
    }

    async function accionPendiente(id, accion, btn) {
        const item      = btn.closest('.client-item');
        const clienteId = item ? item.dataset.clienteId : null;
        const esBorrar  = accion === 'descartar';
        if (!confirm(esBorrar ? '¿Descartás este mensaje? Se eliminará sin enviarse.' : '¿Enviás este mensaje al cliente ahora?')) return;
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + (esBorrar ? 'Descartando...' : 'Enviando...');
        try {
            const url    = API_BASE + '/api/comunicaciones/pendientes/' + id + '/' + (esBorrar ? 'descartar' : 'enviar') + '/';
            const method = esBorrar ? 'DELETE' : 'POST';
            const res    = await fetch(url, { method: method, headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' } });
            const data   = await res.json().catch(function() { return {}; });
            if (res.ok) {
                btn.remove();
                const botonesRestantes = item ? item.querySelectorAll('.btn-enviar-pendiente, .btn-descartar-pendiente') : [];
                if (botonesRestantes.length === 0 && item) {
                    item.style.transition = 'opacity 0.25s';
                    item.style.opacity = '0';
                    setTimeout(function() { item.remove(); cargarPendientes(); }, 260);
                } else {
                    cargarPendientes(clienteId);
                }
            } else {
                alert('Error: ' + (data.error || 'No se pudo completar la acción.'));
                btn.disabled = false;
                btn.innerHTML = esBorrar ? '<i class="fas fa-times"></i> Descartar' : '<i class="fas fa-paper-plane"></i> Enviar';
            }
        } catch (e) {
            alert('Error de conexión.');
            btn.disabled = false;
        }
    }

    // Badge al cargar la pagina
    (async function() {
        try {
            const res = await fetch(API_BASE + '/api/comunicaciones/pendientes/', { headers: { 'Authorization': 'Bearer ' + token } });
            if (res.ok) actualizarBadge((await res.json()).length);
        } catch (e) { /* silencioso */ }
    })();

});
