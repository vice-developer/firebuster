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
    // 🚀 2. CARGA DE DATOS
    // ==========================================
    async function cargarDatos() {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            
            const [resClientes, resMatafuegos] = await Promise.all([
                fetch("http://127.0.0.1:8000/api/clientes/", { headers }),
                fetch("http://127.0.0.1:8000/api/matafuegos/", { headers })
            ]);

            if (resClientes.status === 401 || resMatafuegos.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
                return;
            }

            const clientes = await resClientes.json();
            const matafuegos = await resMatafuegos.json();

            procesarDatos(clientes, matafuegos);

        } catch (error) {
            console.error("Error:", error);
            const msg = '<div class="text-center" style="padding:20px;color:red;">Error de conexión.</div>';
            if(containerPorVencer) containerPorVencer.innerHTML = msg;
            if(containerVencidos) containerVencidos.innerHTML = msg;
        }
    }

    cargarDatos();

    // ==========================================
    // 🧠 3. LÓGICA DE CÁLCULO Y RENDERIZADO
    // ==========================================
    function procesarDatos(clientes, matafuegos) {
        // Agrupar matafuegos por cliente
        const mfPorCliente = {};
        matafuegos.forEach(mf => {
            if (!mfPorCliente[mf.cliente]) mfPorCliente[mf.cliente] = [];
            mfPorCliente[mf.cliente].push(mf);
        });

        let htmlPorVencer = '';
        let htmlVencidos = '';
        const hoy = new Date();
        hoy.setHours(0,0,0,0);

        clientes.forEach(cliente => {
            const susMatafuegos = mfPorCliente[cliente.id] || [];
            
            // Listas temporales para este cliente
            let listaPorVencer = [];
            let listaVencidos = [];

            susMatafuegos.forEach(mf => {
                let estadoMf = null;
                let tipo = '';

                // Analizar Carga
                if (mf.vto_carga) {
                    const fecha = new Date(mf.vto_carga);
                    const diff = (fecha - hoy) / (1000 * 60 * 60 * 24);
                    if (diff < 0) { estadoMf = 'Vencido'; tipo = 'Carga'; }
                    else if (diff <= 60) { estadoMf = 'Por Vencer'; tipo = 'Carga'; }
                }

                // Analizar PH (Prioridad a Vencido)
                if (estadoMf !== 'Vencido' && mf.vto_ph) {
                    const fecha = new Date(mf.vto_ph);
                    const diff = (fecha - hoy) / (1000 * 60 * 60 * 24);
                    if (diff < 0) { estadoMf = 'Vencido'; tipo = 'PH'; }
                    else if (diff <= 60 && !estadoMf) { estadoMf = 'Por Vencer'; tipo = 'PH'; }
                }

                if (estadoMf) {
                    const item = {
                        ...mf,
                        estado_texto: `${tipo} ${estadoMf}`,
                        clase_estado: estadoMf === 'Vencido' ? 'status-vencido' : 'status-por-vencer'
                    };
                    
                    if (estadoMf === 'Vencido') listaVencidos.push(item);
                    else listaPorVencer.push(item);
                }
            });

            // Generar HTML si corresponde
            if (listaPorVencer.length > 0) {
                htmlPorVencer += construirClienteHTML(cliente, listaPorVencer);
            }
            if (listaVencidos.length > 0) {
                htmlVencidos += construirClienteHTML(cliente, listaVencidos);
            }
        });

        // Insertar en el DOM
        containerPorVencer.innerHTML = htmlPorVencer || '<div class="text-center" style="padding:20px;color:#999;">No hay vencimientos próximos.</div>';
        containerVencidos.innerHTML = htmlVencidos || '<div class="text-center" style="padding:20px;color:#999;">No hay vencimientos pendientes.</div>';
    }

    function construirClienteHTML(cliente, listaMatafuegos) {
        const filas = listaMatafuegos.map(mf => `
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

        return `
        <div class="client-item">
          <div class="client-info-bar">
            <div class="client-info">
              <span class="client-name">${cliente.nombre} ${cliente.apellido}</span>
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
                if(arrow) arrow.classList.toggle('open', !isHidden);
                
                // Opcional: Cerrar otros (Si quieres acordeón exclusivo, descomenta esto)
                /*
                const container = infoBar.closest('.client-list');
                container.querySelectorAll('.client-matafuegos-details').forEach(d => {
                    if(d !== details) {
                        d.classList.add('hidden');
                        d.previousElementSibling.querySelector('.flecha-cliente').classList.remove('open');
                    }
                });
                */
            }
        }
    });

});