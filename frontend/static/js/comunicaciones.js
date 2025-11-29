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
                fetch("http://127.0.0.1:8000/api/clientes/", { headers }),
                fetch("http://127.0.0.1:8000/api/matafuegos/", { headers })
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
            if (mf.vto_carga) {
                const diff = (new Date(mf.vto_carga) - hoy) / 86400000;
                if (diff < 0) { prob = 'Vencido'; tipo = 'Carga'; clase = 'status-vencido'; cV = true; }
                else if (diff <= 30) { prob = 'Por Vencer'; tipo = 'Carga'; clase = 'status-por-vencer'; cPV = true; }
            }
            if (mf.vto_ph) {
                const diff = (new Date(mf.vto_ph) - hoy) / 86400000;
                if (diff < 0) {
                    prob = prob ? prob + ' / Vencido' : 'Vencido';
                    tipo = tipo ? tipo + ' / PH' : 'PH';
                    clase = 'status-vencido';
                    phV = true;
                }
                else if (diff <= 30) {
                    if (!prob || prob === 'Por Vencer') { // Solo si no es Vencido ya
                        prob = 'Por Vencer'; tipo = tipo ? tipo + ' / PH' : 'PH'; clase = 'status-por-vencer';
                    }
                    phPV = true;
                }
            }

            if (prob) {
                if (clase.includes('status-vencido')) vC++; else pvC++;
                lista.push({ ...mf, estado_texto: `${tipo} ${prob}`, clase_estado: clase });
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
            <tr data-estado="${mf.estado_texto}">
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
                    const match = (val === 'todos' || status.includes(val));
                    item.style.display = match ? 'block' : 'none';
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

    // =========================================================
    // LOGICA DE ENVÍO Y PLANTILLAS
    // =========================================================
    const templates = {
        "carga": "Estimado [CLIENTE], le recordamos que la carga de su matafuegos está por vencer...",
        "hidraulica": "Estimado [CLIENTE], le informamos que la prueba hidráulica...",
        "": ""
    };

    // --- WhatsApp Logic ---
    const selectWA = document.getElementById('plantilla-select-wa');
    const textWA = document.getElementById('mensaje-textarea-wa');
    if (selectWA) {
        selectWA.addEventListener('change', function () {
            if (this.value === 'resumen') {
                textWA.value = " SE GENERARÁ UN RESUMEN AUTOMÁTICO AL ENVIAR ";
                textWA.disabled = true;
            } else {
                textWA.disabled = false;
                textWA.value = templates[this.value] || ""; // Usa las plantillas simples
            }
        });
    }

    // --- Email Logic ---
    const selectEmail = document.getElementById('plantilla-select-email');
    const textEmail = document.getElementById('mensaje-textarea-email');
    const subjEmail = document.getElementById('asunto-input-email');
    if (selectEmail) {
        selectEmail.addEventListener('change', function () {
            if (this.value === 'resumen') {
                textEmail.value = " SE GENERARÁ UN RESUMEN AUTOMÁTICO AL ENVIAR ";
                textEmail.disabled = true;
                subjEmail.value = "Resumen de Vencimientos";
            } else {
                textEmail.disabled = false;
                textEmail.value = templates[this.value] || "";
                if (this.value === 'carga') subjEmail.value = "Vencimiento de Carga";
                if (this.value === 'hidraulica') subjEmail.value = "Vencimiento de PH";
            }
        });
    }

    function generarResumenDesdeHTML(clientItem) {
        let c = { cV: 0, cPV: 0, phV: 0, phPV: 0 };
        const filas = clientItem.querySelectorAll('.subtabla tbody tr');
        filas.forEach(row => {
            const estadoTexto = row.getAttribute('data-estado') || "";
            if (estadoTexto.includes('Carga Vencido')) c.cV++;
            if (estadoTexto.includes('Carga Por Vencer')) c.cPV++;
            if (estadoTexto.includes('PH Vencido')) c.phV++;
            if (estadoTexto.includes('PH Por Vencer')) c.phPV++;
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
            const plantilla = selectWA.value;
            const msgBase = textWA.value;

            const checked = formWA.querySelectorAll('.client-item input:checked');
            if (checked.length === 0) return alert("Selecciona destinatarios.");
            if (!plantilla && !msgBase) return alert("Selecciona plantilla o escribe mensaje.");

            const btnSubmit = formWA.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Enviando...";

            try {
                // Si es resumen o tiene placeholder, enviamos uno por uno
                if (plantilla === 'resumen' || msgBase.includes('[CLIENTE]')) {
                    let enviados = 0;
                    let errores = 0;

                    for (const cb of checked) {
                        const item = cb.closest('.client-item');
                        const nombre = item.querySelector('.client-name').textContent.trim();
                        const clienteId = cb.value;

                        let mensajeFinal = "";
                        if (plantilla === 'resumen') {
                            const detalle = generarResumenDesdeHTML(item);
                            mensajeFinal = `Estimado ${nombre},\n${detalle}\n\nSaludos,\n*Firebuster*.`;
                        } else {
                            mensajeFinal = msgBase.replace('[CLIENTE]', nombre);
                        }

                        const res = await fetch("http://127.0.0.1:8000/api/comunicaciones/", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                cliente: clienteId,
                                canal: 'whatsapp',
                                asunto: 'Aviso Firebuster',
                                mensaje: mensajeFinal
                            })
                        });

                        if (res.ok) enviados++;
                        else errores++;
                    }
                    alert(`Proceso finalizado.\nEnviados: ${enviados}\nErrores: ${errores}`);

                } else {
                    // Envío Masivo Genérico
                    const ids = Array.from(checked).map(cb => parseInt(cb.value));

                    const res = await fetch("http://127.0.0.1:8000/api/comunicaciones/enviar-masivo/", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            clientes_ids: ids,
                            canal: 'whatsapp',
                            asunto: 'Aviso Firebuster',
                            mensaje: msgBase
                        })
                    });
                    const data = await res.json();
                    alert(`Enviados: ${data.exitosos}\nFallidos: ${data.fallidos}`);
                }
            } catch (error) {
                console.error(error);
                alert("Error de conexión.");
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Enviar";
            }
        });
    }

    // --- ENVÍO EMAIL (BACKEND API) ---
    const formEmail = document.getElementById('form-email');
    if (formEmail) {
        formEmail.addEventListener('submit', async (e) => {
            e.preventDefault();

            const plantilla = selectEmail.value;
            const msgBase = textEmail.value;
            const asuntoBase = subjEmail.value || "Aviso de Firebuster";

            const checked = formEmail.querySelectorAll('.client-item input:checked');
            if (checked.length === 0) return alert("Selecciona destinatarios.");
            if (!plantilla && !msgBase) return alert("Selecciona plantilla o escribe mensaje.");

            const btnSubmit = formEmail.querySelector('button[type="submit"]');
            btnSubmit.disabled = true;
            btnSubmit.textContent = "Enviando...";

            try {
                if (plantilla === 'resumen' || msgBase.includes('[CLIENTE]')) {
                    // Envío individualizado
                    let enviados = 0;
                    let errores = 0;

                    for (const cb of checked) {
                        const item = cb.closest('.client-item');
                        const nombre = item.querySelector('.client-name').textContent.trim();
                        const clienteId = cb.value;

                        let mensajeFinal = "";
                        if (plantilla === 'resumen') {
                            const detalle = generarResumenDesdeHTML(item);
                            mensajeFinal = `Estimado ${nombre},\n\n${detalle}\n\nSaludos,\nFirebuster.`;
                        } else {
                            mensajeFinal = msgBase.replace('[CLIENTE]', nombre);
                        }

                        const res = await fetch("http://127.0.0.1:8000/api/comunicaciones/", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                cliente: clienteId,
                                canal: 'email',
                                asunto: asuntoBase,
                                mensaje: mensajeFinal
                            })
                        });

                        if (res.ok) enviados++;
                        else errores++;
                    }
                    alert(`Proceso finalizado.\nEnviados: ${enviados}\nErrores: ${errores}`);

                } else {
                    // Envío Masivo Genérico
                    const ids = Array.from(checked).map(cb => parseInt(cb.value));

                    const res = await fetch("http://127.0.0.1:8000/api/comunicaciones/enviar-masivo/", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            clientes_ids: ids,
                            canal: 'email',
                            asunto: asuntoBase,
                            mensaje: msgBase
                        })
                    });
                    const data = await res.json();
                    alert(`Enviados: ${data.exitosos}\nFallidos: ${data.fallidos}`);
                }
            } catch (error) {
                console.error(error);
                alert("Error de conexión.");
            } finally {
                btnSubmit.disabled = false;
                btnSubmit.textContent = "Enviar";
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
                if (p.id !== targetId) {
                    p.querySelectorAll('.client-item').forEach(i => i.style.display = 'block');
                    p.querySelectorAll('.filter-popup').forEach(fp => fp.style.display = 'none');
                }
            });
            document.getElementById(targetId).classList.add('active');
        });
    });

});