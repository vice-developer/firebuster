document.addEventListener('DOMContentLoaded', (event) => {

    // --- LÓGICA PARA CAMBIAR DE PESTAÑA ---
    
    const tabs = document.querySelectorAll('.tab');
    const panes = document.querySelectorAll('.tab-content');

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            // 1. Mover el 'active' en los botones de pestaña
            tabs.forEach(item => item.classList.remove('active'));
            tab.classList.add('active');

            // 2. Obtener el ID del panel de contenido que queremos mostrar
            const targetDataTab = tab.getAttribute('data-tab'); // ej: "porVencer"
            const targetPaneId = targetDataTab + 'Container'; // ej: "porVencerContainer"
            
            // 3. Ocultar todos los paneles y mostrar solo el correcto
            panes.forEach(pane => {
                if (pane.id === targetPaneId) {
                    pane.classList.add('active');
                } else {
                    pane.classList.remove('active');
                }
            });
        });
    });

    // --- LÓGICA DE ACORDEÓN ---
    
    // Seleccionamos ambos contenedores de listas
    const allClientLists = document.querySelectorAll('.client-list');

    allClientLists.forEach(clientList => {
        clientList.addEventListener('click', (e) => {
            
            // Buscar la barra de info más cercana
            const infoBar = e.target.closest('.client-info-bar');
            
            if (infoBar) {
                e.preventDefault(); 
                const clientItem = infoBar.closest('.client-item');
                const detailsContainer = clientItem.querySelector('.client-matafuegos-details');
                const arrow = infoBar.querySelector('.flecha-cliente');

                if (!detailsContainer || !arrow) return; // Seguridad

                const isHidden = detailsContainer.classList.toggle('hidden');
                arrow.classList.toggle('open', !isHidden);
                
                // Cerrar otros acordeones en esta misma lista
//                const allItems = clientList.querySelectorAll('.client-item');
//                allItems.forEach(item => {
//                    if (item !== clientItem) {
//                        item.querySelector('.client-matafuegos-details')?.classList.add('hidden');
//                        item.querySelector('.flecha-cliente')?.classList.remove('open');
//                    }
//                });
            }
        });
    });
});