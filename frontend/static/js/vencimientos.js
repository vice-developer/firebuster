document.addEventListener('DOMContentLoaded', () => {

    // 🔐 1. SEGURIDAD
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

    const containerPorVencer = document.getElementById('list-por-vencer');
    const containerVencidos = document.getElementById('list-vencidos');

    // ==========================================
    // 🚀 2. CARGA DE DATOS (NUEVA LÓGICA)
    // ==========================================
    async function cargarDatos() {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };

            // Hacemos las dos peticiones en paralelo al backend
            const [resPorVencer, resVencidos] = await Promise.all([
                fetch("http://" + window.location.hostname + ":8000/api/matafuegos/vencimientos/?estado=por_vencer", { headers }),
                fetch("http://" + window.location.hostname + ":8000/api/matafuegos/vencimientos/?estado=vencido", { headers })
            ]);

            if (resPorVencer.status === 401 || resVencidos.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
                return;
            }

            const dataPorVencer = await resPorVencer.json();
            const dataVencidos = await resVencidos.json();

            // Renderizamos cada lista en su contenedor
            renderizarLista(dataPorVencer, 'list-por-vencer', 'por-vencer');
            renderizarLista(dataVencidos, 'list-vencidos', 'vencido');

        } catch (error) {
            console.error("Error:", error);
            const msg = '<div class="text-center" style="padding:20px;color:red;">Error de conexión.</div>';
            if (containerPorVencer) containerPorVencer.innerHTML = msg;
            if (containerVencidos) containerVencidos.innerHTML = msg;
        }
    }

    cargarDatos();

    // ==========================================
    // 🧠 3. RENDERIZADO
    // ==========================================
    function renderizarLista(listaMatafuegos, containerId, tipoLista) {
        // Agrupar por cliente
        const porCliente = {};

        listaMatafuegos.forEach(mf => {
            if (!porCliente[mf.cliente]) {
                porCliente[mf.cliente] = {
                    id: mf.cliente,
                    nombre: mf.cliente_nombre, // Viene del serializer
                    matafuegos: []
                };
            }
            porCliente[mf.cliente].matafuegos.push(mf);
        });

        let html = '';

        // Iteramos los clientes agrupados
        Object.values(porCliente).forEach(clienteData => {
            html += construirClienteHTML(clienteData, clienteData.matafuegos, tipoLista);
        });

        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = html || '<div class="text-center" style="padding:20px;color:#999;">No hay vencimientos en esta categoría.</div>';
        }
    }

    function construirClienteHTML(cliente, listaMatafuegos, tipoLista) {
        const filas = listaMatafuegos.map(mf => {
            // Lógica de detalle de estado
            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);

            let estados = [];
            let claseEstado = 'status-ok'; // Default

            // Helper para analizar fecha
            const analizarFecha = (fechaStr, nombre) => {
                if (!fechaStr) return;
                const f = new Date(fechaStr);
                // Ajuste de zona horaria simple para comparación de fechas puras
                // (Asumimos que fechaStr viene como YYYY-MM-DD)
                const fDate = new Date(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate());
                const hoyDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

                const diffTime = fDate - hoyDate;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays < 0) {
                    estados.push(`${nombre} VENCIDA`);
                } else if (diffDays >= 0 && diffDays <= 60) {
                    estados.push(`${nombre} Por Vencer`);
                }
            };

            // Analizamos ambas fechas
            // Nota: vto_carga y vto_ph vienen del serializer (fechas calculadas)
            analizarFecha(mf.vto_carga, "Carga");
            analizarFecha(mf.vto_ph, "PH");

            // Determinamos el texto final y la clase
            let estadoTexto = estados.join(" / ") || "OK";

            if (estadoTexto.includes("VENCIDA")) {
                claseEstado = 'status-vencido';
            } else if (estadoTexto.includes("Por Vencer")) {
                claseEstado = 'status-por-vencer';
            }

            // Si por alguna razón el backend lo trajo pero no detectamos nada (borde de horario),
            // fallback al tipo de lista.
            if (estados.length === 0) {
                if (tipoLista === 'vencido') {
                    estadoTexto = "VENCIDO";
                    claseEstado = 'status-vencido';
                } else {
                    estadoTexto = "Por Vencer";
                    claseEstado = 'status-por-vencer';
                }
            }

            return `
            <tr>
                <td>${mf.marca || '-'}</td> 
                <td>${mf.numero_serie || '-'}</td> 
                <td>${mf.tipo || '-'}</td>
                <td>${formatearFecha(mf.vto_carga)}</td> 
                <td>${formatearFecha(mf.vto_ph)}</td>
                <td>${mf.ubicacion || '-'}</td>
                <td><strong class="${claseEstado}">${estadoTexto}</strong></td>
            </tr>
            `;
        }).join('');

        return `
        <div class="client-item">
          <div class="client-info-bar">
            <div class="client-info">
              <span class="client-name">${cliente.nombre}</span>
              <span class="client-id">(ID: ${cliente.id})</span>
            </div>
            <div class="client-actions">
              <div class="client-mf-count">Cant: ${listaMatafuegos.length}</div>
              <div class="client-arrow"><i class="fas fa-chevron-down flecha-cliente"></i></div>
            </div>
          </div>
          <div class="client-matafuegos-details hidden">
            <table class="subtabla">
              <thead>
                <tr><th>Marca</th><th>Número</th><th>Tipo</th><th>Vto. Carga</th><th>Vto. PH</th><th>Ubicación</th><th>Estado</th></tr>
              </thead>
              <tbody>${filas}</tbody>
            </table>
          </div>
        </div>`;
    }


    // ==========================================
    // 4. INTERACTIVIDAD (Tabs y Acordeón)
    // ==========================================

    // Tabs
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-content');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach(item => item.classList.remove('active'));
            tab.classList.add('active');
            const targetId = tab.getAttribute('data-tab') + 'Container';
            panes.forEach(pane => {
                pane.id === targetId ? pane.classList.add('active') : pane.classList.remove('active');
            });
        });
    });

    // Acordeón (Delegación de eventos)
    document.addEventListener('click', (e) => {
        const infoBar = e.target.closest('.client-info-bar');
        if (infoBar) {
            e.preventDefault();
            const details = infoBar.nextElementSibling; // El div .client-matafuegos-details
            const arrow = infoBar.querySelector('.flecha-cliente');

            if (details) {
                const isHidden = details.classList.toggle('hidden');
                if (arrow) arrow.classList.toggle('open', !isHidden);
            }
        }
    });

});