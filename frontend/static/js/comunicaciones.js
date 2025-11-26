document.addEventListener('DOMContentLoaded', () => {
    
    // 🔐 1. SEGURIDAD: Verificar Token
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }
    function formatearFecha(fecha) {
        if (!fecha || fecha === '---') return '---';
        const [year, month, day] = fecha.split('-');
        return `${day}-${month}-${year}`;
    }

    // Referencias a los contenedores de lista
    // (Usamos querySelector para buscar dentro de cada tab específicamente)
    const listContainerWA = document.querySelector('#whatsapp-content .client-list');
    const listContainerEmail = document.querySelector('#email-content .client-list');

    // =========================================================
    // 🚀 2. CARGA DE DATOS (API)
    // =========================================================
    async function cargarDatos() {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            
            // Pedir Clientes y Matafuegos en paralelo
            const [resCl, resMf] = await Promise.all([
                fetch("http://127.0.0.1:8000/api/clientes/", { headers }),
                fetch("http://127.0.0.1:8000/api/matafuegos/", { headers })
            ]);

            if (resCl.status === 401 || resMf.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
                return;
            }

            if (!resCl.ok || !resMf.ok) throw new Error("Error en la API");

            const clientes = await resCl.json();
            const matafuegos = await resMf.json();

            // Procesar y Dibujar
            renderizarListas(clientes, matafuegos);

        } catch (error) {
            console.error("Error:", error);
            const errorMsg = '<div style="padding:20px; text-align:center; color:red;">Error al cargar datos.</div>';
            if(listContainerWA) listContainerWA.innerHTML = errorMsg;
            if(listContainerEmail) listContainerEmail.innerHTML = errorMsg;
        }
    }

    cargarDatos(); // Iniciar carga

    // =========================================================
    // 🧠 3. LÓGICA DE CÁLCULO Y RENDERIZADO
    // =========================================================
    
    function renderizarListas(clientes, matafuegos) {
        // Agrupar matafuegos por cliente para acceso rápido
        const mfPorCliente = {};
        matafuegos.forEach(mf => {
            if (!mfPorCliente[mf.cliente]) mfPorCliente[mf.cliente] = [];
            mfPorCliente[mf.cliente].push(mf);
        });

        // Strings para acumular el HTML
        let htmlWA = '';
        let htmlEmail = '';
        let hayDatos = false;

        // Recorrer cada cliente
        clientes.forEach(cliente => {
            const susMatafuegos = mfPorCliente[cliente.id] || [];
            
            // Calcular estado (Vencido/Por Vencer)
            const info = calcularEstadoVencimiento(susMatafuegos);

            // Solo mostramos si tiene problemas
            if (info.tieneProblemas) {
                hayDatos = true;
                
                // Generar HTML del acordeón
                const itemHTML = construirHTMLCliente(cliente, info);

                // Agregar a la lista correspondiente según datos de contacto
                if (cliente.telefono) htmlWA += itemHTML.replace('NAME_ATTR', 'cliente_wa'); 
                if (cliente.email) htmlEmail += itemHTML.replace('NAME_ATTR', 'cliente_email');
            }
        });

        // Insertar en el DOM
        if (listContainerWA) listContainerWA.innerHTML = htmlWA || '<div class="subtabla-empty" style="padding:15px; text-align:center; color:#999;">No hay clientes con vencimientos.</div>';
        if (listContainerEmail) listContainerEmail.innerHTML = htmlEmail || '<div class="subtabla-empty" style="padding:15px; text-align:center; color:#999;">No hay clientes con vencimientos.</div>';
    }

    function calcularEstadoVencimiento(matafuegos) {
        const hoy = new Date();
        hoy.setHours(0,0,0,0);
        
        let vencidosCount = 0;
        let porVencerCount = 0;
        let dataStatus = []; 
        let listaProblemas = [];

        // Flags para filtros (Se activan si AL MENOS UNO cumple la condición)
        let cVencido=false, cPorVencer=false, phVencido=false, phPorVencer=false;

        matafuegos.forEach(mf => {
            let problemasEsteEquipo = []; // Guardamos todos los problemas de este equipo
            
            // 1. Analizar Carga
            if (mf.vto_carga) {
                const fecha = new Date(mf.vto_carga);
                const diff = (fecha - hoy) / (1000*60*60*24); // Diferencia en días
                
                if (diff < 0) { 
                    problemasEsteEquipo.push({tipo: 'Carga', estado: 'Vencido', clase: 'status-vencido'});
                    cVencido = true; 
                } else if (diff <= 60) { // ✅ CAMBIO: 30 DÍAS
                    problemasEsteEquipo.push({tipo: 'Carga', estado: 'Por Vencer', clase: 'status-por-vencer'});
                    cPorVencer = true; 
                }
            }

            // 2. Analizar PH (AHORA SIEMPRE SE EJECUTA)
            if (mf.vto_ph) {
                const fecha = new Date(mf.vto_ph);
                const diff = (fecha - hoy) / (1000*60*60*24); // Diferencia en días
                
                if (diff < 0) { 
                    problemasEsteEquipo.push({tipo: 'PH', estado: 'Vencido', clase: 'status-vencido'});
                    phVencido = true; 
                } else if (diff <= 30) { // ✅ CAMBIO: 30 DÍAS
                    problemasEsteEquipo.push({tipo: 'PH', estado: 'Por Vencer', clase: 'status-por-vencer'});
                    phPorVencer = true; 
                }
            }

            // Si el equipo tiene algún problema, lo sumamos a la lista
            if (problemasEsteEquipo.length > 0) {
                // Para los contadores globales del cliente, decidimos si cuenta como Vencido o Por Vencer
                // Si tiene AL MENOS UN vencido, suma al contador rojo. Si no, al amarillo.
                const tieneVencido = problemasEsteEquipo.some(p => p.estado === 'Vencido');
                if (tieneVencido) vencidosCount++;
                else porVencerCount++;

                // Creamos el texto para la tabla (ej: "Carga Vencido / PH Por Vencer")
                const textos = problemasEsteEquipo.map(p => `${p.tipo} ${p.estado}`).join(' / ');
                // La clase de color será la del peor estado (rojo si hay vencido, sino amarillo)
                const claseFinal = tieneVencido ? 'status-vencido' : 'status-por-vencer';

                listaProblemas.push({
                    ...mf,
                    estado_texto: textos,
                    clase_estado: claseFinal
                });
            }
        });

        // Construir string de filtros para el HTML
        if (cVencido) dataStatus.push('carga-vencido');
        if (cPorVencer) dataStatus.push('carga-por-vencer');
        if (phVencido) dataStatus.push('ph-vencido');
        if (phPorVencer) dataStatus.push('ph-por-vencer');

        return {
            tieneProblemas: (vencidosCount > 0 || porVencerCount > 0),
            vencidosCount,
            porVencerCount,
            dataStatus: dataStatus.join(' '),
            lista: listaProblemas
        };
    }

    function construirHTMLCliente(cliente, info) {
        // Filas de la subtabla
        const filas = info.lista.map(mf => `
            <tr>
                <td>${mf.marca||'-'}</td> 
                <td>${mf.numero_serie||'-'}</td> 
                <td>${mf.tipo||'-'}</td>
                <td>${formatearFecha(mf.vto_carga)}</td> 
                <td>${formatearFecha(mf.vto_ph)}</td>
                <td>${mf.ubicacion||'-'}</td>
                <td><strong class="${mf.clase_estado}">${mf.estado_texto}</strong></td>
            </tr>
        `).join('');

        // Badges
        let badges = '';
        if (info.vencidosCount > 0) badges += `<div class="status-count status-vencido" title="Vencidos">${info.vencidosCount}</div>`;
        if (info.porVencerCount > 0) badges += `<div class="status-count status-por-vencer" title="Por Vencer">${info.porVencerCount}</div>`;

        const contacto = cliente.telefono || cliente.email || '';

        return `
            <div class="client-item" data-status="${info.dataStatus}">
                <div class="client-info-bar">
                    <label class="client-checkbox-label">
                        <input type="checkbox" name="NAME_ATTR" value="${cliente.id}">
                        <div class="client-info">
                            <span class="client-name">
                                ${cliente.nombre} ${cliente.apellido} <span class="client-id">(ID: ${cliente.id})</span>
                                <span class="client-contact">(${contacto})</span>
                            </span>
                        </div>
                    </label>
                    <div class="client-actions">
                        ${badges}
                        <div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>
                    </div>
                </div>
                <div class="client-matafuegos-details hidden">
                    <table class="subtabla">
                        <thead><tr><th>Marca</th><th>Número</th><th>Tipo</th><th>Vto. Carga</th><th>Vto. PH</th><th>Ubicación</th><th>Estado</th></tr></thead>
                        <tbody>${filas}</tbody>
                    </table>
                </div>
            </div>
        `;
    }


    // =========================================================
    // 4. INTERACTIVIDAD DE UI (Acordeón, Filtros, Tabs)
    // =========================================================

    // --- ACORDEÓN (Delegación de eventos para elementos dinámicos) ---
    document.addEventListener('click', (e) => {
        const infoBar = e.target.closest('.client-info-bar');
        // Si clic en checkbox, ignorar
        if (e.target.closest('.client-checkbox-label') && e.target.tagName === 'INPUT') return;
        if (e.target.closest('.client-checkbox-label')) return; // Clic en label texto

        if (infoBar) {
            e.preventDefault();
            const item = infoBar.closest('.client-item');
            const details = item.querySelector('.client-matafuegos-details');
            const arrow = item.querySelector('.flecha-cliente');
            
            if (details) {
                const isHidden = details.classList.toggle('hidden');
                arrow.classList.toggle('open', !isHidden);
                
                // Cerrar otros (Exclusivo)
                const parentList = item.parentNode;
                parentList.querySelectorAll('.client-item').forEach(sibling => {
                    if (sibling !== item) {
                        sibling.querySelector('.client-matafuegos-details')?.classList.add('hidden');
                        sibling.querySelector('.flecha-cliente')?.classList.remove('open');
                    }
                });
            }
        }
    });

    // --- TABS ---
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const targetId = tab.getAttribute('data-tab') + '-content';
            panes.forEach(p => {
                p.classList.remove('active');
                // Resetear filtros visuales al cambiar tab
                const items = p.querySelectorAll('.client-item');
                items.forEach(i => i.style.display = 'block');
            });
            
            document.getElementById(targetId).classList.add('active');
        });
    });

    // --- SELECCIONAR TODOS ---
    document.querySelectorAll('.select-all-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const container = this.closest('.client-list-container');
            // Solo checkboxes visibles
            const visibles = Array.from(container.querySelectorAll('.client-item'))
                .filter(item => item.style.display !== 'none')
                .map(item => item.querySelector('input[type="checkbox"]'));
            
            const todosMarcados = visibles.every(cb => cb.checked);
            visibles.forEach(cb => cb.checked = !todosMarcados);
            this.textContent = !todosMarcados ? 'Deseleccionar todos' : 'Seleccionar todos';
        });
    });

    // --- FILTROS (POPUP) ---
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const popup = btn.closest('.client-list-header').querySelector('.filter-popup');
            document.querySelectorAll('.filter-popup').forEach(p => { if(p!==popup) p.style.display='none'; });
            popup.style.display = (popup.style.display === 'block') ? 'none' : 'block';
        });
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.filter-popup') && !e.target.closest('.filter-btn')) {
            document.querySelectorAll('.filter-popup').forEach(p => p.style.display = 'none');
        }
    });

    // --- APLICAR FILTRO ---
    document.querySelectorAll('.filter-popup input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', function() {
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


    // =========================================================
    // 5. ENVÍO Y PLANTILLAS
    // =========================================================
    
    // Plantillas (Igual que antes)
    const templates = {
        "carga": "Estimado [CLIENTE], le recordamos que la carga de su matafuegos está por vencer...",
        "hidraulica": "Estimado [CLIENTE], le informamos que la prueba hidráulica...",
        "": ""
    };

    // Logic para WhatsApp Form
    const waSelect = document.getElementById('plantilla-select-wa');
    const waText = document.getElementById('mensaje-textarea-wa');
    if (waSelect) {
        waSelect.addEventListener('change', function() {
            if (this.value === 'resumen') {
                const counts = getClientCounts(this.closest('.tab-pane'));
                waText.value = generarMensajeResumen(counts);
            } else {
                waText.value = templates[this.value] || "";
            }
        });
    }
    
    // Logic para Email Form
    const emailSelect = document.getElementById('plantilla-select-email');
    const emailText = document.getElementById('mensaje-textarea-email');
    const emailSubject = document.getElementById('asunto-input-email');
    if (emailSelect) {
        emailSelect.addEventListener('change', function() {
            if (this.value === 'resumen') {
                const counts = getClientCounts(this.closest('.tab-pane'));
                emailText.value = generarMensajeResumen(counts);
                emailSubject.value = "Resumen de Vencimientos";
            } else {
                emailText.value = templates[this.value] || "";
                // Setear asunto simple
                if(this.value==='carga') emailSubject.value = "Vencimiento de Carga";
                if(this.value==='hidraulica') emailSubject.value = "Vencimiento de PH";
            }
        });
    }

    function getClientCounts(pane) {
        const checked = pane.querySelectorAll('.client-item input:checked');
        let c = {cV:0, cPV:0, phV:0, phPV:0};
        checked.forEach(cb => {
            const s = cb.closest('.client-item').getAttribute('data-status');
            if(s.includes('carga-vencido')) c.cV++;
            if(s.includes('carga-por-vencer')) c.cPV++;
            if(s.includes('ph-vencido')) c.phV++;
            if(s.includes('ph-por-vencer')) c.phPV++;
        });
        return c;
    }

    function generarMensajeResumen(c) {
        return `Estimado [CLIENTE],\nSus equipos tienen:\nCarga Vencida: ${c.cV}\nCarga Por Vencer: ${c.cPV}\nPH Vencida: ${c.phV}\nPH Por Vencer: ${c.phPV}\nSaludos.`;
    }

    // ENVÍO WHATSAPP (CLICK TO CHAT)
    const formWA = document.getElementById('form-whatsapp');
    if (formWA) {
        formWA.addEventListener('submit', (e) => {
            e.preventDefault();
            const msgBase = waText.value;
            const checked = formWA.querySelectorAll('.client-item input:checked');
            
            if (checked.length === 0) return alert("Selecciona clientes");
            if (!msgBase) return alert("Escribe un mensaje");
            if (checked.length > 2 && !confirm(`Abrir ${checked.length} pestañas?`)) return;

            checked.forEach(cb => {
                const item = cb.closest('.client-item');
                const nombre = item.querySelector('.client-name').textContent.split(' (ID')[0].trim();
                let tel = item.querySelector('.client-contact').textContent.replace(/\D/g, '');
                if (!tel.startsWith('54')) tel = '549' + tel;

                const msgFinal = msgBase.replace('[CLIENTE]', nombre);
                window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msgFinal)}`, '_blank');
            });
        });
    }

});