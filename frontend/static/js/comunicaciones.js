// Espera a que todo el contenido del HTML se cargue
document.addEventListener('DOMContentLoaded', (event) => {

    // --- LÓGICA DE AUTOCOMPLETAR PLANTILLAS (REDISEÑADA) ---

    // --- Formulario de WhatsApp ---
    const plantillaSelectWA = document.getElementById('plantilla-select-wa');
    const mensajeTextareaWA = document.getElementById('mensaje-textarea-wa');

    if (plantillaSelectWA) {
        plantillaSelectWA.addEventListener('change', function() {
            const valorSeleccionado = this.value;
            const pane = this.closest('.tab-pane');
            const counts = getClientCounts(pane); // Obtenemos los contadores
            
            // Generamos el mensaje dinámicamente
            mensajeTextareaWA.value = generarMensaje(valorSeleccionado, counts);
        });
    }

    // --- Formulario de Email ---
    const plantillaSelectEmail = document.getElementById('plantilla-select-email');
    const mensajeTextareaEmail = document.getElementById('mensaje-textarea-email');
    const asuntoInputEmail = document.getElementById('asunto-input-email'); 

    if (plantillaSelectEmail) {
        plantillaSelectEmail.addEventListener('change', function() {
            const valorSeleccionado = this.value;
            const pane = this.closest('.tab-pane');
            const counts = getClientCounts(pane); // Obtenemos los contadores

            // Generamos el mensaje Y el asunto
            mensajeTextareaEmail.value = generarMensaje(valorSeleccionado, counts);
            asuntoInputEmail.value = generarAsunto(valorSeleccionado, counts);
        });
    }

    /**
     * Genera el asunto del email dinámicamente
     */
    function generarAsunto(valor) {
        switch (valor) {
            case "resumen":
                return "Resumen de Vencimientos de Equipos";
            case "carga":
                return "Aviso de Vencimiento de Carga";
            case "hidraulica":
                return "Aviso de Vencimiento de Prueba Hidráulica";
            default:
                return "";
        }
    }

    /**
     * Genera el cuerpo del mensaje dinámicamente
     */
    function generarMensaje(valor, counts) {
        const saludo = "Estimado [CLIENTE],\n\n";
        const despedida = "\n\nQuedamos a disposición.\nSaludos,\nFirebuster.";

        switch (valor) {
            case "resumen": {
                let partes = [];
                if (counts.cargaVencido > 0) partes.push("carga vencida");
                if (counts.cargaPorVencer > 0) partes.push("carga por vencer");
                if (counts.phVencido > 0) partes.push("PH vencido");
                if (counts.phPorVencer > 0) partes.push("PH por vencer");

                if (partes.length === 0) {
                    return saludo + "Le informamos que todos sus equipos se encuentran al día." + despedida;
                }
                return saludo + `Le informamos que su/s equipo/s tienen ${partes.join(' y ')}.` + despedida;
            }
                
            case "carga": {
                let totalCarga = counts.cargaVencido + counts.cargaPorVencer;
                if (totalCarga === 0) {
                    return saludo + "Le informamos que las cargas de sus equipos se encuentran al día." + despedida;
                }
                let estadoCarga = [];
                if (counts.cargaVencido > 0) estadoCarga.push("vencida");
                if (counts.cargaPorVencer > 0) estadoCarga.push("por vencer");
                
                return saludo + `Le queremos informar que tiene ${totalCarga} matafuego/s con la carga ${estadoCarga.join(' y ')}. Contáctenos para programar el servicio.` + despedida;
            }

            case "hidraulica": {
                let totalPH = counts.phVencido + counts.phPorVencer;
                if (totalPH === 0) {
                    return saludo + "Le informamos que las pruebas hidráulicas (PH) de sus equipos se encuentran al día." + despedida;
                }
                let estadoPH = [];
                if (counts.phVencido > 0) estadoPH.push("vencida");
                if (counts.phPorVencer > 0) estadoPH.push("por vencer");

                return saludo + `Le queremos informar que tiene ${totalPH} matafuego/s con la prueba hidráulica ${estadoPH.join(' y ')}. Contáctenos para programar el servicio.` + despedida;
            }
                
            default:
                return ""; // Si selecciona "Seleccionar plantilla"
        }
    }


    /**
     * Cuenta los vencimientos de TODOS los clientes SELECCIONADOS en un panel
     */
    function getClientCounts(pane) {
        const checkedClients = pane.querySelectorAll('.client-item input[type="checkbox"]:checked');
        let counts = { cargaVencido: 0, cargaPorVencer: 0, phVencido: 0, phPorVencer: 0 };
        
        checkedClients.forEach(cb => {
            const item = cb.closest('.client-item');
            const dataStatus = item.getAttribute('data-status');
            
            if (dataStatus.includes('carga-vencido')) counts.cargaVencido++;
            if (dataStatus.includes('carga-por-vencer')) counts.cargaPorVencer++;
            if (dataStatus.includes('ph-vencido')) counts.phVencido++;
            if (dataStatus.includes('ph-por-vencer')) counts.phPorVencer++;
        });
        return counts;
    }


    // --- LÓGICA DE FILTRADO DE CLIENTES ---
    
    const allFilterBtns = document.querySelectorAll('.filter-btn');
    const allRadioFilters = document.querySelectorAll('.filter-popup input[type="radio"]');

    allFilterBtns.forEach(button => {
        button.addEventListener('click', (e) => {
            e.stopPropagation(); 
            const popup = button.closest('.client-list-header').querySelector('.filter-popup');
            document.querySelectorAll('.filter-popup').forEach(p => {
                if (p !== popup) p.style.display = 'none';
            });
            popup.style.display = (popup.style.display === 'block') ? 'none' : 'block';
        });
    });

    allRadioFilters.forEach(radio => {
        radio.addEventListener('click', function() {
            const filterValue = this.value;
            const containerPane = this.closest('.tab-pane');
            const clientItems = containerPane.querySelectorAll('.client-list .client-item');
            const popup = this.closest('.filter-popup');
            
            clientItems.forEach(item => {
                const itemStatus = item.getAttribute('data-status');
                const matchesFilter = (filterValue === 'todos' || itemStatus.includes(filterValue));
                item.style.display = matchesFilter ? 'block' : 'none';

                if (matchesFilter) {
                    const vencidoCountEl = item.querySelector('.status-vencido');
                    const porVencerCountEl = item.querySelector('.status-por-vencer');
                    
                    if (vencidoCountEl) vencidoCountEl.style.display = parseInt(vencidoCountEl.textContent) > 0 ? 'inline-block' : 'none';
                    if (porVencerCountEl) porVencerCountEl.style.display = parseInt(porVencerCountEl.textContent) > 0 ? 'inline-block' : 'none';

                    if (filterValue !== 'todos') {
                        if (!filterValue.includes('vencido') && vencidoCountEl) {
                            vencidoCountEl.style.display = 'none';
                        }
                        if (!filterValue.includes('por-vencer') && porVencerCountEl) {
                            porVencerCountEl.style.display = 'none';
                        }
                    }

                    const subTableRows = item.querySelectorAll('.subtabla tbody tr');
                    subTableRows.forEach(row => {
                        const estadoCell = row.cells[6]?.querySelector('strong');
                        if (!estadoCell) return;
                        const estadoText = estadoCell.textContent.toLowerCase().replace(' ', '-');
                        
                        if (filterValue === 'todos' || estadoText.includes(filterValue)) {
                            row.style.display = 'table-row';
                        } else {
                            row.style.display = 'none';
                        }
                    });
                }
            });

            const selectAllBtn = containerPane.querySelector('.select-all-btn');
            if (selectAllBtn) {
                selectAllBtn.textContent = 'Seleccionar todos';
            }
            if (popup) {
                popup.style.display = 'none';
            }
        });
    });

    document.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-popup').forEach(popup => {
            if (!popup.contains(e.target)) {
                const filterBtn = popup.closest('.client-list-header').querySelector('.filter-btn');
                if (e.target !== filterBtn) {
                    popup.style.display = 'none';
                }
            }
        });
    });


    // --- LÓGICA PARA CAMBIAR DE PESTAÑA ---
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach(item => item.classList.remove('active'));
            tab.classList.add('active');
            const targetDataTab = tab.getAttribute('data-tab');
            const targetPaneId = targetDataTab + '-content';    
            
            panes.forEach(pane => {
                pane.classList.remove('active');
                const filterRadio = pane.querySelector('.filter-popup input[value="todos"]');
                if (filterRadio) {
                    filterRadio.checked = true;
                }
                const clientItems = pane.querySelectorAll('.client-list .client-item');
                clientItems.forEach(item => {
                    item.style.display = 'block';
                    const vencidoCountEl = item.querySelector('.status-vencido');
                    const porVencerCountEl = item.querySelector('.status-por-vencer');
                    if (vencidoCountEl) vencidoCountEl.style.display = parseInt(vencidoCountEl.textContent) > 0 ? 'inline-block' : 'none';
                    if (porVencerCountEl) porVencerCountEl.style.display = parseInt(porVencerCountEl.textContent) > 0 ? 'inline-block' : 'none';
                    const subTableRows = item.querySelectorAll('.subtabla tbody tr');
                    subTableRows.forEach(row => row.style.display = 'table-row');
                });
                const selectAllBtn = pane.querySelector('.select-all-btn');
                if (selectAllBtn) {
                    selectAllBtn.textContent = 'Seleccionar todos';
                }
                const popup = pane.querySelector('.filter-popup');
                if (popup) {
                    popup.style.display = 'none';
                }
            });
            const targetPane = document.getElementById(targetPaneId);
            if (targetPane) {
                targetPane.classList.add('active');
            }
        });
    });

    // --- LÓGICA "SELECCIONAR TODOS" ---
    const selectAllButtons = document.querySelectorAll('.select-all-btn');

    selectAllButtons.forEach(button => {
        button.addEventListener('click', function() {
            const container = this.closest('.client-list-container');
            const allCheckboxes = container.querySelectorAll('.client-list .client-item input[type="checkbox"]');
            const visibleCheckboxes = [...allCheckboxes].filter(cb => {
                const item = cb.closest('.client-item');
                return item.style.display !== 'none';
            });
            const allVisibleChecked = visibleCheckboxes.every(cb => cb.checked);
            const newState = !allVisibleChecked;
            visibleCheckboxes.forEach(clientCheckbox => {
                clientCheckbox.checked = newState;
            });
            this.textContent = newState ? 'Deseleccionar todos' : 'Seleccionar todos';
        });
    });

    // --- Lógica para que el botón se resetee ---
    document.querySelectorAll('.client-list .client-item input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', function() {
            if (!this.checked) {
                const container = this.closest('.client-list-container');
                const selectAllBtn = container.querySelector('.select-all-btn');
                if (selectAllBtn) {
                    selectAllBtn.textContent = 'Seleccionar todos';
                }
            }
        });
    });


    // --- LÓGICA DE ACORDEÓN ---
    const allClientLists = document.querySelectorAll('.client-list');

    allClientLists.forEach(clientList => {
        clientList.addEventListener('click', (e) => {
            
            if (e.target.closest('.client-checkbox-label')) {
                return; 
            }

            const infoBar = e.target.closest('.client-info-bar');
            
            if (infoBar) {
                e.preventDefault(); 
                const clientItem = infoBar.closest('.client-item');
                const detailsContainer = clientItem.querySelector('.client-matafuegos-details');
                const arrow = infoBar.querySelector('.flecha-cliente');
                if (!detailsContainer || !arrow) return;
                const isHidden = detailsContainer.classList.toggle('hidden');
                arrow.classList.toggle('open', !isHidden);
                
                const allItems = clientList.querySelectorAll('.client-item');
                allItems.forEach(item => {
                    if (item !== clientItem) {
                        const details = item.querySelector('.client-matafuegos-details');
                        if (details) details.classList.add('hidden');
                        
                        const otherArrow = item.querySelector('.flecha-cliente');
                        if (otherArrow) otherArrow.classList.remove('open');
                    }
                });
            }
        });
    });
    
    // ===================================================
    // ✅ INICIO: LÓGICA DE ENVÍO DE WHATSAPP (RESTAURADA)
    // ===================================================
    
    const formWA = document.getElementById('form-whatsapp');

    if (formWA) {
        formWA.addEventListener('submit', function(e) {
            e.preventDefault(); // Evita que el formulario se envíe
            
            const mensaje = mensajeTextareaWA.value;
            if (!mensaje) {
                alert("Por favor, escribe un mensaje o selecciona una plantilla.");
                return;
            }

            // 1. Encontrar todos los checkboxes SELECCIONADOS en la pestaña de WA
            const checkedClients = formWA.querySelectorAll('.client-list .client-item input[type="checkbox"]:checked');
            
            if (checkedClients.length === 0) {
                alert("Por favor, selecciona al menos un destinatario.");
                return;
            }

            // 2. Advertir al operador sobre las ventanas emergentes
            if (checkedClients.length > 2) {
                if (!confirm(`Vas a abrir ${checkedClients.length} pestañas de WhatsApp.\n\nTu navegador podría bloquearlas. ¿Deseas continuar?`)) {
                    return;
                }
            }

            // 3. Abrir una pestaña por cada cliente
            checkedClients.forEach(checkbox => {
                const clientItem = checkbox.closest('.client-item');
                const contactSpan = clientItem.querySelector('.client-contact');
                const clientNameSpan = clientItem.querySelector('.client-name');
                
                // 1. Limpiar el número de teléfono
                let telefono = contactSpan.textContent.replace(/[() -]/g, '');

                // 2. Añadir prefijo de país (¡IMPORTANTE!)
                if (!telefono.startsWith('54')) {
                    telefono = '549' + telefono; // Asumiendo Argentina
                }

                // 3. Personalizar el mensaje con el nombre
                let mensajePersonalizado = mensaje;
                if (clientNameSpan) {
                    const nombreCliente = clientNameSpan.textContent.split(' (ID:')[0].trim();
                    mensajePersonalizado = mensaje.replace('[CLIENTE]', nombreCliente);
                }
                
                // 4. Codificar y abrir
                const mensajeCodificado = encodeURIComponent(mensajePersonalizado);
                const url = `https://wa.me/${telefono}?text=${mensajeCodificado}`;
                window.open(url, '_blank');
            });
        });
    }
    // ✅ FIN: LÓGICA DE ENVÍO DE WHATSAPP
    // ===================================================

}); // Cierre final del DOMContentLoaded