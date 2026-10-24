document.addEventListener('DOMContentLoaded', () => {

    // =========================================================================
    // 🔐 1. SEGURIDAD Y CONFIGURACIÓN INICIAL
    // =========================================================================
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    const API_BASE = "http://" + window.location.hostname + ":8000";
    const headersAuth = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    // Cache de datos
    let cacheClientes = [];
    let cacheMatafuegos = [];
    let cacheVencidosInfo = []; // Array de { cliente, info, mensajeConsolidado }

    // =========================================================================
    // 🗂️ 2. CONTROL DE PESTAÑAS (VENCIDOS / RETIROS)
    // =========================================================================
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const targetPaneId = tab.getAttribute('data-tab') + '-content';
            panes.forEach(pane => {
                pane.classList.remove('active');
                pane.style.display = 'none';
            });

            const targetPane = document.getElementById(targetPaneId);
            if (targetPane) {
                targetPane.classList.add('active');
                targetPane.style.display = 'block';
            }

            if (tab.getAttribute('data-tab') === 'retiros') {
                cargarRetiros();
            }
        });
    });

    // =========================================================================
    // 📅 3. UTILIDADES DE FECHAS Y TEXTO
    // =========================================================================
    function formatearFecha(fechaStr) {
        if (!fechaStr || fechaStr === '---') return '---';
        const parts = fechaStr.split('-');
        if (parts.length === 3) {
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return fechaStr;
    }

    // =========================================================================
    // 🚨 4. MÓDULO: AVISOS DE VENCIMIENTO (WHATSAPP + EMAIL UNIFICADOS)
    // =========================================================================
    const listContainerVencidos = document.getElementById('lista-vencidos');
    const inputBusquedaVencidos = document.getElementById('busqueda-vencidos');
    const btnSelectAllVencidos = document.getElementById('btn-select-all-vencidos');
    const btnMasivoAmbos = document.getElementById('btn-masivo-ambos');
    const btnMasivoWa = document.getElementById('btn-masivo-wa');
    const btnMasivoEmail = document.getElementById('btn-masivo-email');

    async function cargarDatosVencimientos() {
        if (!listContainerVencidos) return;
        try {
            const [resClientes, resMatafuegos] = await Promise.all([
                fetch(`${API_BASE}/api/clientes/`, { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_BASE}/api/matafuegos/`, { headers: { 'Authorization': `Bearer ${token}` } })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
                return;
            }

            if (!resClientes.ok || !resMatafuegos.ok) {
                throw new Error("Error al consultar la API de clientes/matafuegos");
            }

            cacheClientes = await resClientes.json();
            cacheMatafuegos = await resMatafuegos.json();

            renderizarAvisosVencimiento();
        } catch (error) {
            console.error("Error al cargar vencimientos:", error);
            listContainerVencidos.innerHTML = '<div class="text-center" style="padding:25px;color:#ef4444;"><i class="fas fa-exclamation-triangle"></i> Error al conectar con el servidor.</div>';
        }
    }

    function calcularEstadoVencimiento(matafuegos) {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);

        let vC = 0, pvC = 0;
        let cV = false, cPV = false, phV = false, phPV = false;
        const lista = [];

        matafuegos.forEach(mf => {
            let prob = null, tipo = '', clase = '';
            let isCV = false, isCPV = false, isPhV = false, isPhPV = false;

            if (mf.vto_carga) {
                const diff = (new Date(mf.vto_carga) - hoy) / 86400000;
                if (diff < 0) {
                    prob = 'Vencido'; tipo = 'Carga'; clase = 'status-vencido'; cV = true; isCV = true;
                } else if (diff <= 30) {
                    prob = 'Por Vencer'; tipo = 'Carga'; clase = 'status-por-vencer'; cPV = true; isCPV = true;
                }
            }

            if (mf.vto_ph) {
                const diff = (new Date(mf.vto_ph) - hoy) / 86400000;
                if (diff < 0) {
                    prob = prob ? `${prob} / Vencido` : 'Vencido';
                    tipo = tipo ? `${tipo} / PH` : 'PH';
                    clase = 'status-vencido';
                    phV = true; isPhV = true;
                } else if (diff <= 30) {
                    if (!prob || prob === 'Por Vencer') {
                        prob = 'Por Vencer'; tipo = tipo ? `${tipo} / PH` : 'PH'; clase = 'status-por-vencer';
                    }
                    phPV = true; isPhPV = true;
                }
            }

            if (prob) {
                if (clase.includes('status-vencido')) vC++; else pvC++;

                const rowDataStatusArr = [];
                if (isCV) rowDataStatusArr.push('carga-vencido');
                if (isCPV) rowDataStatusArr.push('carga-por-vencer');
                if (isPhV) rowDataStatusArr.push('ph-vencido');
                if (isPhPV) rowDataStatusArr.push('ph-por-vencer');

                lista.push({
                    ...mf,
                    estado_texto: `${tipo} ${prob}`,
                    clase_estado: clase,
                    dt_status: rowDataStatusArr.join(' ')
                });
            }
        });

        const dataStatus = [];
        if (cV) dataStatus.push('carga-vencido');
        if (cPV) dataStatus.push('carga-por-vencer');
        if (phV) dataStatus.push('ph-vencido');
        if (phPV) dataStatus.push('ph-por-vencer');

        return {
            tieneProblemas: (vC > 0 || pvC > 0),
            vencidosCount: vC,
            porVencerCount: pvC,
            dataStatus: dataStatus.join(' '),
            lista
        };
    }

    function construirMensajeConsolidadoVencimiento(cliente, equiposAfectados) {
        const nombre = `${cliente.nombre} ${cliente.apellido || ''}`.trim();
        const lineasEquipos = equiposAfectados.map(mf => {
            const id = mf.numero_serie || `ID #${mf.id_matafuego || '-'}`;
            const tipoInfo = mf.tipo ? `(${mf.tipo}${mf.kilos ? ` ${mf.kilos}kg` : ''})` : '';
            return `• N/S: ${id} ${tipoInfo} — ${mf.estado_texto}`;
        }).join('\n');

        return `Estimado/a ${nombre},\n\nLe informamos desde FIREBUSTER el estado de mantenimiento reglamentario de sus equipos:\n\n${lineasEquipos}\n\nLe sugerimos coordinar el retiro o acercar sus matafuegos a nuestro taller (Avellaneda y Beiro) para su recarga y control periódico.\nHorarios: Lun a Vie de 08:00 a 18:00 hs.\n\n¡Muchas gracias por confiar en Firebuster!`;
    }

    function renderizarAvisosVencimiento() {
        if (!listContainerVencidos) return;

        // Agrupar matafuegos por cliente
        const mfPorCliente = {};
        cacheMatafuegos.forEach(mf => {
            const cid = mf.cliente;
            if (!mfPorCliente[cid]) mfPorCliente[cid] = [];
            mfPorCliente[cid].push(mf);
        });

        cacheVencidosInfo = [];

        cacheClientes.forEach(cliente => {
            const info = calcularEstadoVencimiento(mfPorCliente[cliente.id] || []);
            if (info.tieneProblemas) {
                const mensaje = construirMensajeConsolidadoVencimiento(cliente, info.lista);
                cacheVencidosInfo.push({
                    cliente,
                    info,
                    mensajeConsolidado: mensaje
                });
            }
        });

        if (cacheVencidosInfo.length === 0) {
            listContainerVencidos.innerHTML = '<div class="text-center" style="padding:30px;color:var(--text-muted);"><i class="fas fa-check-circle" style="color:#10b981;font-size:24px;margin-bottom:8px;display:block;"></i>No hay matafuegos vencidos ni por vencer en los próximos 30 días. Todo el parque se encuentra al día.</div>';
            return;
        }

        listContainerVencidos.innerHTML = cacheVencidosInfo.map(item => {
            const { cliente, info, mensajeConsolidado } = item;

            // Badges de canales disponibles
            let channelBadges = '';
            if (cliente.telefono) {
                channelBadges += `<span class="badge-channel badge-channel-wa" title="WhatsApp disponible"><i class="fa-brands fa-whatsapp"></i> ${cliente.telefono}</span>`;
            }
            if (cliente.email) {
                channelBadges += `<span class="badge-channel badge-channel-mail" title="Email disponible"><i class="fa-solid fa-envelope"></i> ${cliente.email}</span>`;
            }
            if (!cliente.telefono && !cliente.email) {
                channelBadges = `<span class="badge-channel badge-channel-none">Sin contacto registrado</span>`;
            }

            // Badges de cantidades
            let countBadges = '';
            if (info.vencidosCount > 0) {
                countBadges += `<div class="status-count status-vencido" title="Equipos Vencidos"><i class="fa-solid fa-circle-exclamation"></i> ${info.vencidosCount} Vencidos</div>`;
            }
            if (info.porVencerCount > 0) {
                countBadges += `<div class="status-count status-por-vencer" title="Equipos Por Vencer"><i class="fa-solid fa-clock"></i> ${info.porVencerCount} Por Vencer</div>`;
            }

            // Filas de la subtabla compacta
            const filasTabla = info.lista.map(mf => `
                <tr data-status="${mf.dt_status}">
                    <td><strong>${mf.marca || '-'}</strong></td>
                    <td>${mf.numero_serie || '-'}</td>
                    <td>${mf.tipo || '-'} ${mf.kilos ? `(${mf.kilos}kg)` : ''}</td>
                    <td>${formatearFecha(mf.vto_carga)}</td>
                    <td>${formatearFecha(mf.vto_ph)}</td>
                    <td>${mf.ubicacion || '-'}</td>
                    <td><strong class="${mf.clase_estado}">${mf.estado_texto}</strong></td>
                </tr>
            `).join('');

            // Botones de acción directos
            let btnAmbos = '';
            if (cliente.telefono && cliente.email) {
                btnAmbos = `<button type="button" class="btn btn-enviar-ambos btn-enviar-individual-ambos" data-cliente-id="${cliente.id}" title="Enviar simultáneamente por WhatsApp y Email en un solo clic">
                    <i class="fa-solid fa-paper-plane"></i> Enviar Ambos (WA + Mail)
                </button>`;
            }
            let btnWa = '';
            if (cliente.telefono) {
                btnWa = `<button type="button" class="btn btn-enviar-wa btn-enviar-individual-wa" data-cliente-id="${cliente.id}">
                    <i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp
                </button>`;
            }
            let btnEmail = '';
            if (cliente.email) {
                btnEmail = `<button type="button" class="btn btn-enviar-mail btn-enviar-individual-mail" data-cliente-id="${cliente.id}">
                    <i class="fa-solid fa-envelope"></i> Enviar por Mail
                </button>`;
            }

            return `
            <div class="client-item" data-cliente-id="${cliente.id}" data-status="${info.dataStatus}">
                <div class="client-info-bar">
                    <label class="client-checkbox-label">
                        <input type="checkbox" class="check-vencido" value="${cliente.id}">
                        <div class="client-info">
                            <span class="client-name">${cliente.nombre} ${cliente.apellido || ''}</span>
                            <div class="client-channels">${channelBadges}</div>
                        </div>
                    </label>
                    <div class="client-actions">
                        ${countBadges}
                        <div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>
                    </div>
                </div>

                <div class="client-matafuegos-details hidden">
                    <table class="subtabla">
                        <thead>
                            <tr>
                                <th>Marca</th>
                                <th>N/S</th>
                                <th>Tipo / Kilos</th>
                                <th>Vto. Carga</th>
                                <th>Vto. PH</th>
                                <th>Ubicación</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>${filasTabla}</tbody>
                    </table>

                    <div class="mensaje-consolidado-box">
                        <div class="mensaje-consolidado-header">
                            <span><i class="fa-solid fa-message"></i> Vista previa del mensaje consolidado a enviar:</span>
                            <small>${info.lista.length} equipo(s) incluido(s)</small>
                        </div>
                        <div class="mensaje-consolidado-text">${mensajeConsolidado}</div>
                    </div>

                    <div class="card-acciones-footer">
                        ${btnAmbos}
                        ${btnWa}
                        ${btnEmail}
                    </div>
                </div>
            </div>`;
        }).join('');

        activarEventosVencimientosUI();
    }

    function activarEventosVencimientosUI() {
        // Evento acordeón expandir/colapsar
        listContainerVencidos.querySelectorAll('.client-info-bar').forEach(bar => {
            bar.addEventListener('click', (e) => {
                if (e.target.closest('.client-checkbox-label') || e.target.closest('button')) return;
                const item = bar.closest('.client-item');
                const det = item.querySelector('.client-matafuegos-details');
                const arr = item.querySelector('.flecha-cliente');
                if (det) det.classList.toggle('hidden');
                if (arr) arr.classList.toggle('open');
            });
        });

        // Eventos botón individual Ambos (WhatsApp + Email)
        listContainerVencidos.querySelectorAll('.btn-enviar-individual-ambos').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const cid = btn.dataset.clienteId;
                const itemData = cacheVencidosInfo.find(x => String(x.cliente.id) === String(cid));
                if (!itemData) return;

                if (!confirm(`¿Enviar aviso de vencimiento a ${itemData.cliente.nombre} por ambos canales (WhatsApp Y Email)?`)) return;

                btn.disabled = true;
                const origHtml = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando ambos...';

                let waOk = false, emailOk = false;
                let waErr = '', emailErr = '';

                // 1. WhatsApp
                try {
                    const resWa = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: cid,
                            canal: 'whatsapp',
                            asunto: 'Aviso de Vencimiento de Matafuegos',
                            mensaje: itemData.mensajeConsolidado
                        })
                    });
                    if (resWa.ok) waOk = true;
                    else {
                        const d = await resWa.json().catch(() => ({}));
                        waErr = d.detail || d.error || 'Error al conectar';
                    }
                } catch { waErr = 'Error de red'; }

                // 2. Email
                try {
                    const resMail = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: cid,
                            canal: 'email',
                            asunto: 'Resumen de Vencimiento de Matafuegos — Firebuster',
                            mensaje: itemData.mensajeConsolidado
                        })
                    });
                    if (resMail.ok) emailOk = true;
                    else {
                        const d = await resMail.json().catch(() => ({}));
                        emailErr = d.detail || d.error || 'Error al conectar';
                    }
                } catch { emailErr = 'Error de red'; }

                const resumen = [];
                if (waOk) resumen.push('✔️ WhatsApp: Enviado exitosamente'); else resumen.push(`❌ WhatsApp: ${waErr}`);
                if (emailOk) resumen.push('✔️ Email: Enviado exitosamente'); else resumen.push(`❌ Email: ${emailErr}`);

                alert(`Resultado del aviso combinado:\n\n${resumen.join('\n')}`);

                if (waOk || emailOk) {
                    btn.innerHTML = '<i class="fas fa-check"></i> Enviados';
                    btn.style.background = '#10b981';
                } else {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            });
        });

        // Eventos botón individual WhatsApp
        listContainerVencidos.querySelectorAll('.btn-enviar-individual-wa').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const cid = btn.dataset.clienteId;
                const itemData = cacheVencidosInfo.find(x => String(x.cliente.id) === String(cid));
                if (!itemData) return;

                if (!confirm(`¿Enviar aviso de vencimiento por WhatsApp a ${itemData.cliente.nombre}?`)) return;

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: cid,
                            canal: 'whatsapp',
                            asunto: 'Aviso de Vencimiento de Matafuegos',
                            mensaje: itemData.mensajeConsolidado
                        })
                    });
                    const data = await res.json().catch(() => ({}));

                    if (res.ok) {
                        alert(`✔️ Aviso enviado correctamente por WhatsApp a ${itemData.cliente.nombre}.`);
                        btn.innerHTML = '<i class="fas fa-check"></i> Enviado';
                        btn.style.backgroundColor = '#10b981';
                    } else {
                        alert(`❌ No se pudo enviar por WhatsApp: ${data.detail || data.error || 'Error al conectar'}`);
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp';
                    }
                } catch (err) {
                    alert('Error de conexión con el backend.');
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp';
                }
            });
        });

        // Eventos botón individual Mail
        listContainerVencidos.querySelectorAll('.btn-enviar-individual-mail').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const cid = btn.dataset.clienteId;
                const itemData = cacheVencidosInfo.find(x => String(x.cliente.id) === String(cid));
                if (!itemData) return;

                if (!confirm(`¿Enviar aviso de vencimiento por Email a ${itemData.cliente.nombre}?`)) return;

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: cid,
                            canal: 'email',
                            asunto: 'Resumen de Vencimiento de Matafuegos — Firebuster',
                            mensaje: itemData.mensajeConsolidado
                        })
                    });
                    const data = await res.json().catch(() => ({}));

                    if (res.ok) {
                        alert(`✔️ Correo enviado correctamente a ${itemData.cliente.email}.`);
                        btn.innerHTML = '<i class="fas fa-check"></i> Enviado';
                        btn.style.backgroundColor = '#10b981';
                    } else {
                        alert(`❌ No se pudo enviar por Mail: ${data.detail || data.error || 'Error al conectar'}`);
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fa-solid fa-envelope"></i> Enviar por Mail';
                    }
                } catch (err) {
                    alert('Error de conexión con el backend.');
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-solid fa-envelope"></i> Enviar por Mail';
                }
            });
        });
    }

    // --- Filtros rápidos (Pills) ---
    document.querySelectorAll('.filter-pills .pill-btn').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.filter-pills .pill-btn').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');

            const filtro = pill.getAttribute('data-filter');
            aplicarFiltrosVencidos();
        });
    });

    // --- Búsqueda en tiempo real ---
    if (inputBusquedaVencidos) {
        inputBusquedaVencidos.addEventListener('input', () => {
            aplicarFiltrosVencidos();
        });
    }

    function aplicarFiltrosVencidos() {
        const texto = inputBusquedaVencidos ? inputBusquedaVencidos.value.trim().toLowerCase() : '';
        const pillActiva = document.querySelector('.filter-pills .pill-btn.active');
        const filtroTipo = pillActiva ? pillActiva.getAttribute('data-filter') : 'todos';

        document.querySelectorAll('#lista-vencidos .client-item').forEach(item => {
            const nombre = item.querySelector('.client-name').textContent.toLowerCase();
            const channels = item.querySelector('.client-channels').textContent.toLowerCase();
            const status = item.getAttribute('data-status') || '';

            const matchTexto = !texto || nombre.includes(texto) || channels.includes(texto);
            const matchTipo = (filtroTipo === 'todos' || status.includes(filtroTipo));

            if (matchTexto && matchTipo) {
                item.style.display = 'block';
                // Filtrar filas de la subtabla interna
                item.querySelectorAll('.subtabla tbody tr').forEach(tr => {
                    const rowStatus = tr.getAttribute('data-status') || '';
                    tr.style.display = (filtroTipo === 'todos' || rowStatus.includes(filtroTipo)) ? '' : 'none';
                });
            } else {
                item.style.display = 'none';
            }
        });
    }

    // --- Botón Seleccionar Todos ---
    if (btnSelectAllVencidos) {
        btnSelectAllVencidos.addEventListener('click', () => {
            const checkboxes = listContainerVencidos.querySelectorAll('.client-item:not([style*="display: none"]) .check-vencido');
            const allChecked = [...checkboxes].every(c => c.checked);
            checkboxes.forEach(c => c.checked = !allChecked);

            btnSelectAllVencidos.querySelector('span').textContent = !allChecked ? 'Deseleccionar todos' : 'Seleccionar todos';
        });
    }

    // --- Envíos Masivos (WhatsApp + Email Simultáneo) ---
    if (btnMasivoAmbos) {
        btnMasivoAmbos.addEventListener('click', async () => {
            const checkedBoxes = listContainerVencidos.querySelectorAll('.client-item:not([style*="display: none"]) .check-vencido:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheVencidosInfo.filter(x => seleccionados.includes(String(x.cliente.id)));
            const validos = candidatos.filter(x => x.cliente.telefono || x.cliente.email);

            if (validos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee teléfono ni correo electrónico registrado.");
                return;
            }

            const conWa = validos.filter(x => x.cliente.telefono).length;
            const conEmail = validos.filter(x => x.cliente.email).length;

            if (!confirm(`Se enviará el aviso de vencimiento consolidado a ${validos.length} cliente(s) por ambos canales:\n\n• WhatsApp: ${conWa} cliente(s)\n• Email: ${conEmail} cliente(s)\n\n¿Confirmar envío masivo simultáneo?`)) return;

            btnMasivoAmbos.disabled = true;
            const origHtml = btnMasivoAmbos.innerHTML;
            btnMasivoAmbos.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo (WA + Mail)...';

            let waEnviados = 0, waFallidos = 0;
            let emailEnviados = 0, emailFallidos = 0;

            for (const item of validos) {
                if (item.cliente.telefono) {
                    try {
                        const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                            method: 'POST',
                            headers: headersAuth,
                            body: JSON.stringify({
                                cliente: item.cliente.id,
                                canal: 'whatsapp',
                                asunto: 'Aviso de Vencimiento de Matafuegos',
                                mensaje: item.mensajeConsolidado
                            })
                        });
                        if (res.ok) waEnviados++; else waFallidos++;
                    } catch { waFallidos++; }
                }

                if (item.cliente.email) {
                    try {
                        const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                            method: 'POST',
                            headers: headersAuth,
                            body: JSON.stringify({
                                cliente: item.cliente.id,
                                canal: 'email',
                                asunto: 'Resumen de Vencimiento de Matafuegos — Firebuster',
                                mensaje: item.mensajeConsolidado
                            })
                        });
                        if (res.ok) emailEnviados++; else emailFallidos++;
                    } catch { emailFallidos++; }
                }
            }

            alert(`Envío masivo combinado finalizado.\n\n📱 WhatsApp:\n  ✔️ Enviados: ${waEnviados}\n  ❌ Fallidos: ${waFallidos}\n\n📧 Email:\n  ✔️ Enviados: ${emailEnviados}\n  ❌ Fallidos: ${emailFallidos}`);
            btnMasivoAmbos.disabled = false;
            btnMasivoAmbos.innerHTML = origHtml;
        });
    }

    // --- Envíos Masivos (WhatsApp) ---
    if (btnMasivoWa) {
        btnMasivoWa.addEventListener('click', async () => {
            const checkedBoxes = listContainerVencidos.querySelectorAll('.client-item:not([style*="display: none"]) .check-vencido:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheVencidosInfo.filter(x => seleccionados.includes(String(x.cliente.id)) && x.cliente.telefono);

            if (candidatos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee un teléfono registrado para WhatsApp.");
                return;
            }

            if (!confirm(`Se enviará el aviso de vencimiento consolidado a ${candidatos.length} cliente(s) por WhatsApp. ¿Confirmar envío?`)) return;

            btnMasivoWa.disabled = true;
            btnMasivoWa.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo...';

            let enviados = 0, fallidos = 0;
            for (const item of candidatos) {
                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: item.cliente.id,
                            canal: 'whatsapp',
                            asunto: 'Aviso de Vencimiento de Matafuegos',
                            mensaje: item.mensajeConsolidado
                        })
                    });
                    if (res.ok) enviados++; else fallidos++;
                } catch {
                    fallidos++;
                }
            }

            alert(`Envío masivo finalizado.\n✔️ Enviados: ${enviados}\n❌ Fallidos: ${fallidos}`);
            btnMasivoWa.disabled = false;
            btnMasivoWa.innerHTML = '<i class="fa-brands fa-whatsapp"></i> <span>WhatsApp Masivo</span>';
        });
    }

    // --- Envíos Masivos (Email) ---
    if (btnMasivoEmail) {
        btnMasivoEmail.addEventListener('click', async () => {
            const checkedBoxes = listContainerVencidos.querySelectorAll('.client-item:not([style*="display: none"]) .check-vencido:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheVencidosInfo.filter(x => seleccionados.includes(String(x.cliente.id)) && x.cliente.email);

            if (candidatos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee un correo electrónico registrado.");
                return;
            }

            if (!confirm(`Se enviará el aviso de vencimiento consolidado a ${candidatos.length} cliente(s) por Email. ¿Confirmar envío?`)) return;

            btnMasivoEmail.disabled = true;
            btnMasivoEmail.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo...';

            let enviados = 0, fallidos = 0;
            for (const item of candidatos) {
                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente: item.cliente.id,
                            canal: 'email',
                            asunto: 'Resumen de Vencimiento de Matafuegos — Firebuster',
                            mensaje: item.mensajeConsolidado
                        })
                    });
                    if (res.ok) enviados++; else fallidos++;
                } catch {
                    fallidos++;
                }
            }

            alert(`Envío masivo finalizado.\n✔️ Enviados: ${enviados}\n❌ Fallidos: ${fallidos}`);
            btnMasivoEmail.disabled = false;
            btnMasivoEmail.innerHTML = '<i class="fa-solid fa-envelope"></i> <span>Email Masivo</span>';
        });
    }

    // =========================================================================
    // 📦 5. MÓDULO: AVISOS DE RETIRO (EQUIPOS RECARGADOS LISTOS EN TALLER)
    // =========================================================================
    const listContainerRetiros = document.getElementById('lista-retiros');
    const badgeRetiros = document.getElementById('badge-retiros');
    const inputBusquedaRetiros = document.getElementById('busqueda-retiros');
    const btnSelectAllRetiros = document.getElementById('btn-select-all-retiros');
    const btnMasivoRetirosAmbos = document.getElementById('btn-masivo-retiros-ambos');
    const btnMasivoRetirosWa = document.getElementById('btn-masivo-retiros-wa');
    const btnMasivoRetirosEmail = document.getElementById('btn-masivo-retiros-email');

    let cacheRetirosInfo = []; // Array de clientes con retiros consolidados

    function actualizarBadgeRetiros(count) {
        if (!badgeRetiros) return;
        badgeRetiros.textContent = count;
        badgeRetiros.style.display = count > 0 ? 'inline-flex' : 'none';
    }

    async function cargarRetiros(keepOpenClienteId) {
        if (!listContainerRetiros) return;
        listContainerRetiros.innerHTML = '<div class="text-center" style="padding:25px;color:var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> Cargando avisos de retiro...</div>';

        try {
            const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.status === 401) { window.location.href = '/login/'; return; }
            const pendientes = res.ok ? await res.json() : [];

            if (pendientes.length === 0) {
                cacheRetirosInfo = [];
                actualizarBadgeRetiros(0);
                listContainerRetiros.innerHTML = '<div class="text-center" style="padding:30px;color:var(--text-muted);"><i class="fas fa-check-circle" style="color:#10b981;font-size:24px;margin-bottom:8px;display:block;"></i>No hay avisos de retiro pendientes. Todos los equipos cargados fueron notificados o retirados.</div>';
                return;
            }

            // Agrupación inteligente por cliente
            const grupos = {};
            pendientes.forEach(p => {
                const cid = p.cliente;
                if (!grupos[cid]) {
                    const clienteData = cacheClientes.find(c => c.id === cid) || {
                        id: cid,
                        nombre: p.cliente_nombre || `Cliente #${cid}`,
                        telefono: '',
                        email: ''
                    };

                    grupos[cid] = {
                        id: cid,
                        cliente: clienteData,
                        nombre: p.cliente_nombre || `${clienteData.nombre} ${clienteData.apellido || ''}`.trim(),
                        telefono: clienteData.telefono || '',
                        email: clienteData.email || '',
                        todosIds: [],
                        idsWa: [],
                        idsEmail: [],
                        equipos: new Map()
                    };
                }

                grupos[cid].todosIds.push(p.id);
                if (p.canal === 'whatsapp') grupos[cid].idsWa.push(p.id);
                if (p.canal === 'email') grupos[cid].idsEmail.push(p.id);

                const msg = p.mensaje || '';
                grupos[cid].equipos.set(msg, {
                    asunto: p.asunto || 'Aviso de retiro',
                    mensajeOriginal: msg
                });
            });

            cacheRetirosInfo = Object.values(grupos);
            actualizarBadgeRetiros(cacheRetirosInfo.length);

            listContainerRetiros.innerHTML = cacheRetirosInfo.map(g => {
                const cantEquipos = g.equipos.size;
                const cantText = cantEquipos === 1 ? '1 equipo listo para retirar' : `${cantEquipos} equipos listos para retirar`;

                // Badges de canales
                let channelBadges = '';
                if (g.telefono || g.idsWa.length > 0) {
                    channelBadges += `<span class="badge-channel badge-channel-wa"><i class="fa-brands fa-whatsapp"></i> ${g.telefono || 'WhatsApp'}</span>`;
                }
                if (g.email || g.idsEmail.length > 0) {
                    channelBadges += `<span class="badge-channel badge-channel-mail"><i class="fa-solid fa-envelope"></i> ${g.email || 'Email'}</span>`;
                }
                if (!g.telefono && !g.email && g.idsWa.length === 0 && g.idsEmail.length === 0) {
                    channelBadges = `<span class="badge-channel badge-channel-none">Sin contacto registrado</span>`;
                }

                // Generar Mensaje Único Consolidado de Retiro
                const lineasEquipos = [];
                let idx = 1;
                g.equipos.forEach(item => {
                    const matchNs = item.mensajeOriginal.match(/Equipo N\/S:\s*([^\n]+)/i);
                    const matchCarga = item.mensajeOriginal.match(/Fecha de carga:\s*([^\n]+)/i);
                    const matchVto = item.mensajeOriginal.match(/Próximo vencimiento:\s*([^\n]+)/i);

                    if (matchNs) {
                        const ns = matchNs[1].trim();
                        const carga = matchCarga ? matchCarga[1].trim() : '';
                        const vto = matchVto ? matchVto[1].trim() : '';
                        lineasEquipos.push(`• Equipo N/S: ${ns} ${carga ? `(Carga: ${carga})` : ''} ${vto ? `— Próx. Vto: ${vto}` : ''}`);
                    } else {
                        lineasEquipos.push(`• Equipo ${idx++}: ${item.asunto}`);
                    }
                });

                const mensajeConsolidadoRetiro = `Estimado/a ${g.nombre},\n\nLe informamos que sus equipos (${cantEquipos}) ya se encuentran recargados y listos para retirar en nuestro taller:\n\n${lineasEquipos.join('\n')}\n\nPuede pasar a retirarlos en nuestro taller (Avellaneda y Beiro) de Lun a Vie de 08:00 a 18:00 hs.\n\n¡Muchas gracias por confiar en Firebuster!`;
                g.mensajeConsolidadoRetiro = mensajeConsolidadoRetiro;

                // Botones
                const allIdsStr = g.todosIds.join(',');
                const waIdsStr = g.idsWa.join(',');
                const emailIdsStr = g.idsEmail.join(',');

                let btnAmbos = '';
                if ((g.telefono || g.idsWa.length > 0) && (g.email || g.idsEmail.length > 0)) {
                    btnAmbos = `<button type="button" class="btn btn-enviar-ambos btn-retiro-ambos" data-cliente-id="${g.id}" data-ids="${allIdsStr}" title="Enviar aviso consolidado de retiro por WhatsApp y Email en un solo clic">
                        <i class="fa-solid fa-paper-plane"></i> Enviar Ambos (WA + Mail)
                    </button>`;
                }

                const btnWa = `<button type="button" class="btn btn-enviar-wa btn-retiro-wa" data-cliente-id="${g.id}" data-ids="${waIdsStr || allIdsStr}">
                    <i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp
                </button>`;

                const btnEmail = `<button type="button" class="btn btn-enviar-mail btn-retiro-email" data-cliente-id="${g.id}" data-ids="${emailIdsStr || allIdsStr}">
                    <i class="fa-solid fa-envelope"></i> Enviar por Mail
                </button>`;

                const btnDescartar = `<button type="button" class="btn btn-descartar-aviso btn-retiro-descartar" data-ids="${allIdsStr}">
                    <i class="fa-solid fa-trash-can"></i> Descartar aviso
                </button>`;

                return `
                <div class="client-item" data-cliente-id="${g.id}">
                    <div class="client-info-bar">
                        <label class="client-checkbox-label">
                            <input type="checkbox" class="check-retiro" value="${g.id}">
                            <div class="client-info">
                                <span class="client-name">${g.nombre}</span>
                                <div class="client-channels">${channelBadges}</div>
                            </div>
                        </label>
                        <div class="client-actions">
                            <div class="status-count status-listo"><i class="fa-solid fa-check"></i> ${cantText}</div>
                            <div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>
                        </div>
                    </div>

                    <div class="client-matafuegos-details hidden">
                        <div class="mensaje-consolidado-box">
                            <div class="mensaje-consolidado-header">
                                <span><i class="fa-solid fa-box-open"></i> Mensaje consolidado de retiro (${cantEquipos} equipo(s)):</span>
                                <small>1 solo envío al cliente</small>
                            </div>
                            <div class="mensaje-consolidado-text" data-msg="${encodeURIComponent(mensajeConsolidadoRetiro)}">${mensajeConsolidadoRetiro}</div>
                        </div>

                        <div class="card-acciones-footer">
                            ${btnAmbos}
                            ${btnWa}
                            ${btnEmail}
                            ${btnDescartar}
                        </div>
                    </div>
                </div>`;
            }).join('');

            activarEventosRetirosUI(keepOpenClienteId);

        } catch (error) {
            console.error("Error al cargar retiros:", error);
            listContainerRetiros.innerHTML = '<div class="text-center" style="padding:25px;color:#ef4444;">Error al conectar con el servidor.</div>';
        }
    }

    function activarEventosRetirosUI(keepOpenClienteId) {
        // Evento acordeón
        listContainerRetiros.querySelectorAll('.client-info-bar').forEach(bar => {
            bar.addEventListener('click', (e) => {
                if (e.target.closest('.client-checkbox-label') || e.target.closest('button')) return;
                const item = bar.closest('.client-item');
                const det = item.querySelector('.client-matafuegos-details');
                const arr = item.querySelector('.flecha-cliente');
                if (det) det.classList.toggle('hidden');
                if (arr) arr.classList.toggle('open');
            });
        });

        if (keepOpenClienteId) {
            const openItem = listContainerRetiros.querySelector(`.client-item[data-cliente-id="${keepOpenClienteId}"]`);
            if (openItem) {
                openItem.querySelector('.client-matafuegos-details')?.classList.remove('hidden');
                openItem.querySelector('.flecha-cliente')?.classList.add('open');
            }
        }

        // Envío Ambos consolidado individual (WhatsApp + Email)
        listContainerRetiros.querySelectorAll('.btn-retiro-ambos').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const clienteId = btn.dataset.clienteId;
                const ids = (btn.dataset.ids || '').split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);
                const item = btn.closest('.client-item');
                const msgBox = item.querySelector('.mensaje-consolidado-text');
                const mensaje = msgBox ? decodeURIComponent(msgBox.dataset.msg) : '';

                if (!confirm("¿Enviar aviso consolidado de retiro por WhatsApp Y por Email al cliente?")) return;

                btn.disabled = true;
                const origHtml = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando ambos...';

                let waOk = false, emailOk = false;
                let waErr = '', emailErr = '';

                // WhatsApp
                try {
                    const resWa = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: clienteId,
                            canal: 'whatsapp',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: mensaje,
                            ids: ids
                        })
                    });
                    if (resWa.ok) waOk = true;
                    else {
                        const d = await resWa.json().catch(() => ({}));
                        waErr = d.error || 'Error al conectar';
                    }
                } catch { waErr = 'Error de conexión'; }

                // Email
                try {
                    const resMail = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: clienteId,
                            canal: 'email',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: mensaje,
                            ids: ids
                        })
                    });
                    if (resMail.ok) emailOk = true;
                    else {
                        const d = await resMail.json().catch(() => ({}));
                        emailErr = d.error || 'Error al conectar';
                    }
                } catch { emailErr = 'Error de conexión'; }

                const resumen = [];
                if (waOk) resumen.push('✔️ WhatsApp: Enviado exitosamente'); else resumen.push(`❌ WhatsApp: ${waErr}`);
                if (emailOk) resumen.push('✔️ Email: Enviado exitosamente'); else resumen.push(`❌ Email: ${emailErr}`);

                alert(`Resultado del aviso de retiro combinado:\n\n${resumen.join('\n')}`);
                cargarRetiros();
            });
        });

        // Envío WhatsApp consolidado individual
        listContainerRetiros.querySelectorAll('.btn-retiro-wa').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const clienteId = btn.dataset.clienteId;
                const ids = (btn.dataset.ids || '').split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);
                const item = btn.closest('.client-item');
                const msgBox = item.querySelector('.mensaje-consolidado-text');
                const mensaje = msgBox ? decodeURIComponent(msgBox.dataset.msg) : '';

                if (!confirm("¿Enviar aviso consolidado de retiro por WhatsApp al cliente?")) return;

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: clienteId,
                            canal: 'whatsapp',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: mensaje,
                            ids: ids
                        })
                    });
                    const data = await res.json().catch(() => ({}));

                    if (res.ok) {
                        alert("✔️ Aviso de retiro enviado con éxito por WhatsApp.");
                        cargarRetiros();
                    } else {
                        alert(`❌ No se pudo enviar por WhatsApp: ${data.error || 'Error al conectar'}`);
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp';
                    }
                } catch {
                    alert("Error de conexión al enviar el aviso.");
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-brands fa-whatsapp"></i> Enviar WhatsApp';
                }
            });
        });

        // Envío Mail consolidado individual
        listContainerRetiros.querySelectorAll('.btn-retiro-email').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const clienteId = btn.dataset.clienteId;
                const ids = (btn.dataset.ids || '').split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);
                const item = btn.closest('.client-item');
                const msgBox = item.querySelector('.mensaje-consolidado-text');
                const mensaje = msgBox ? decodeURIComponent(msgBox.dataset.msg) : '';

                if (!confirm("¿Enviar aviso consolidado de retiro por Email al cliente?")) return;

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: clienteId,
                            canal: 'email',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: mensaje,
                            ids: ids
                        })
                    });
                    const data = await res.json().catch(() => ({}));

                    if (res.ok) {
                        alert("✔️ Correo de retiro enviado con éxito.");
                        cargarRetiros();
                    } else {
                        alert(`❌ No se pudo enviar por Mail: ${data.error || 'Error al conectar'}`);
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fa-solid fa-envelope"></i> Enviar por Mail';
                    }
                } catch {
                    alert("Error de conexión al enviar el correo.");
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-solid fa-envelope"></i> Enviar por Mail';
                }
            });
        });

        // Descartar aviso individual
        listContainerRetiros.querySelectorAll('.btn-retiro-descartar').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const ids = (btn.dataset.ids || '').split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);

                if (!confirm("¿Descartar este aviso de retiro? Se eliminarán los borradores pendientes de este cliente sin enviar mensajes.")) return;

                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Descartando...';

                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/descartar/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({ ids: ids })
                    });

                    if (res.ok) {
                        cargarRetiros();
                    } else {
                        alert("No se pudo descartar el aviso.");
                        btn.disabled = false;
                        btn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Descartar aviso';
                    }
                } catch {
                    alert("Error de conexión.");
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fa-solid fa-trash-can"></i> Descartar aviso';
                }
            });
        });
    }

    // --- Botón Seleccionar Todos en Retiros ---
    if (btnSelectAllRetiros) {
        btnSelectAllRetiros.addEventListener('click', () => {
            const checkboxes = listContainerRetiros.querySelectorAll('.client-item:not([style*="display: none"]) .check-retiro');
            const allChecked = [...checkboxes].every(c => c.checked);
            checkboxes.forEach(c => c.checked = !allChecked);

            btnSelectAllRetiros.querySelector('span').textContent = !allChecked ? 'Deseleccionar todos' : 'Seleccionar todos';
        });
    }

    // --- Envíos Masivos Combinados de Retiro (WhatsApp + Email) ---
    if (btnMasivoRetirosAmbos) {
        btnMasivoRetirosAmbos.addEventListener('click', async () => {
            const checkedBoxes = listContainerRetiros.querySelectorAll('.client-item:not([style*="display: none"]) .check-retiro:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista de retiros.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheRetirosInfo.filter(x => seleccionados.includes(String(x.id)));
            const validos = candidatos.filter(x => x.telefono || x.email || x.idsWa.length > 0 || x.idsEmail.length > 0);

            if (validos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee teléfono ni correo electrónico registrado.");
                return;
            }

            const conWa = validos.filter(x => x.telefono || x.idsWa.length > 0).length;
            const conEmail = validos.filter(x => x.email || x.idsEmail.length > 0).length;

            if (!confirm(`Se enviará el aviso consolidado de retiro a ${validos.length} cliente(s) por ambos canales:\n\n• WhatsApp: ${conWa} cliente(s)\n• Email: ${conEmail} cliente(s)\n\n¿Confirmar envío masivo simultáneo?`)) return;

            btnMasivoRetirosAmbos.disabled = true;
            const origHtml = btnMasivoRetirosAmbos.innerHTML;
            btnMasivoRetirosAmbos.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo (WA + Mail)...';

            let waEnviados = 0, waFallidos = 0;
            let emailEnviados = 0, emailFallidos = 0;

            for (const item of validos) {
                // WhatsApp
                if (item.telefono || item.idsWa.length > 0) {
                    try {
                        const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                            method: 'POST',
                            headers: headersAuth,
                            body: JSON.stringify({
                                cliente_id: item.id,
                                canal: 'whatsapp',
                                asunto: '🧯 Equipos listos para retirar — Firebuster',
                                mensaje: item.mensajeConsolidadoRetiro,
                                ids: item.todosIds
                            })
                        });
                        if (res.ok) waEnviados++; else waFallidos++;
                    } catch { waFallidos++; }
                }

                // Email
                if (item.email || item.idsEmail.length > 0) {
                    try {
                        const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                            method: 'POST',
                            headers: headersAuth,
                            body: JSON.stringify({
                                cliente_id: item.id,
                                canal: 'email',
                                asunto: '🧯 Equipos listos para retirar — Firebuster',
                                mensaje: item.mensajeConsolidadoRetiro,
                                ids: item.todosIds
                            })
                        });
                        if (res.ok) emailEnviados++; else emailFallidos++;
                    } catch { emailFallidos++; }
                }
            }

            alert(`Envío masivo combinado de retiros finalizado.\n\n📱 WhatsApp:\n  ✔️ Enviados: ${waEnviados}\n  ❌ Fallidos: ${waFallidos}\n\n📧 Email:\n  ✔️ Enviados: ${emailEnviados}\n  ❌ Fallidos: ${emailFallidos}`);
            btnMasivoRetirosAmbos.disabled = false;
            btnMasivoRetirosAmbos.innerHTML = origHtml;
            cargarRetiros();
        });
    }

    // --- Envíos Masivos de Retiro (WhatsApp) ---
    if (btnMasivoRetirosWa) {
        btnMasivoRetirosWa.addEventListener('click', async () => {
            const checkedBoxes = listContainerRetiros.querySelectorAll('.client-item:not([style*="display: none"]) .check-retiro:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista de retiros.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheRetirosInfo.filter(x => seleccionados.includes(String(x.id)) && (x.telefono || x.idsWa.length > 0));

            if (candidatos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee un teléfono registrado para WhatsApp.");
                return;
            }

            if (!confirm(`Se enviará el aviso consolidado de retiro a ${candidatos.length} cliente(s) por WhatsApp. ¿Confirmar envío?`)) return;

            btnMasivoRetirosWa.disabled = true;
            btnMasivoRetirosWa.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo...';

            let enviados = 0, fallidos = 0;
            for (const item of candidatos) {
                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: item.id,
                            canal: 'whatsapp',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: item.mensajeConsolidadoRetiro,
                            ids: item.todosIds
                        })
                    });
                    if (res.ok) enviados++; else fallidos++;
                } catch {
                    fallidos++;
                }
            }

            alert(`Envío masivo de retiros finalizado.\n✔️ Enviados: ${enviados}\n❌ Fallidos: ${fallidos}`);
            btnMasivoRetirosWa.disabled = false;
            btnMasivoRetirosWa.innerHTML = '<i class="fa-brands fa-whatsapp"></i> <span>WhatsApp Masivo</span>';
            cargarRetiros();
        });
    }

    // --- Envíos Masivos de Retiro (Email) ---
    if (btnMasivoRetirosEmail) {
        btnMasivoRetirosEmail.addEventListener('click', async () => {
            const checkedBoxes = listContainerRetiros.querySelectorAll('.client-item:not([style*="display: none"]) .check-retiro:checked');
            if (checkedBoxes.length === 0) {
                alert("Por favor seleccioná al menos un cliente de la lista de retiros.");
                return;
            }

            const seleccionados = Array.from(checkedBoxes).map(cb => cb.value);
            const candidatos = cacheRetirosInfo.filter(x => seleccionados.includes(String(x.id)) && (x.email || x.idsEmail.length > 0));

            if (candidatos.length === 0) {
                alert("Ninguno de los clientes seleccionados posee un correo electrónico registrado.");
                return;
            }

            if (!confirm(`Se enviará el aviso consolidado de retiro a ${candidatos.length} cliente(s) por Email. ¿Confirmar envío?`)) return;

            btnMasivoRetirosEmail.disabled = true;
            btnMasivoRetirosEmail.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando masivo...';

            let enviados = 0, fallidos = 0;
            for (const item of candidatos) {
                try {
                    const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/enviar-consolidado/`, {
                        method: 'POST',
                        headers: headersAuth,
                        body: JSON.stringify({
                            cliente_id: item.id,
                            canal: 'email',
                            asunto: '🧯 Equipos listos para retirar — Firebuster',
                            mensaje: item.mensajeConsolidadoRetiro,
                            ids: item.todosIds
                        })
                    });
                    if (res.ok) enviados++; else fallidos++;
                } catch {
                    fallidos++;
                }
            }

            alert(`Envío masivo de correos de retiro finalizado.\n✔️ Enviados: ${enviados}\n❌ Fallidos: ${fallidos}`);
            btnMasivoRetirosEmail.disabled = false;
            btnMasivoRetirosEmail.innerHTML = '<i class="fa-solid fa-envelope"></i> <span>Email Masivo</span>';
            cargarRetiros();
        });
    }

    // --- Búsqueda en avisos de retiro ---
    if (inputBusquedaRetiros) {
        inputBusquedaRetiros.addEventListener('input', () => {
            const texto = inputBusquedaRetiros.value.trim().toLowerCase();
            document.querySelectorAll('#lista-retiros .client-item').forEach(item => {
                const nombre = item.querySelector('.client-name').textContent.toLowerCase();
                const msg = item.querySelector('.mensaje-consolidado-text')?.textContent.toLowerCase() || '';
                item.style.display = (!texto || nombre.includes(texto) || msg.includes(texto)) ? 'block' : 'none';
            });
        });
    }

    // =========================================================================
    // 🚀 INICIALIZACIÓN
    // =========================================================================
    cargarDatosVencimientos();

    // Actualizar badge de retiros silenciosamente al cargar
    (async function initBadgeRetiros() {
        try {
            const res = await fetch(`${API_BASE}/api/comunicaciones/pendientes/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                const clientesSet = new Set(data.map(p => p.cliente));
                actualizarBadgeRetiros(clientesSet.size);
            }
        } catch { /* silencioso */ }
    })();

});
