// Espera a que todo el contenido del HTML se cargue
document.addEventListener('DOMContentLoaded', (event) => {

  // --- LÓGICA DE AUTOCOMPLETAR PLANTILLAS ---
  
  const plantillas = {
    "carga": "Estimado cliente, le recordamos que la carga de su matafuegos está próxima a vencer. Por favor, contáctenos para programar el servicio.\n\nSaludos,\nFirebuster.",
    "hidraulica": "Estimado cliente, le informamos que la prueba hidráulica de su matafuegos debe realizarse próximamente. Contáctenos para coordinar la revisión.\n\nSaludos,\nFirebuster.",
    "": ""
  };
  
  // --- Formulario de WhatsApp ---
  const plantillaSelectWA = document.getElementById('plantilla-select-wa');
  const mensajeTextareaWA = document.getElementById('mensaje-textarea-wa');

  if (plantillaSelectWA) {
    plantillaSelectWA.addEventListener('change', function() {
      const valorSeleccionado = this.value; 
      if (mensajeTextareaWA) {
        mensajeTextareaWA.value = plantillas[valorSeleccionado];
      }
    });
  }

  // --- Formulario de Email (con lógica para Asunto) ---
  const plantillaSelectEmail = document.getElementById('plantilla-select-email');
  const mensajeTextareaEmail = document.getElementById('mensaje-textarea-email');
  const asuntoInputEmail = document.getElementById('asunto-input-email'); 

  if (plantillaSelectEmail) {
    plantillaSelectEmail.addEventListener('change', function() {
      const valorSeleccionado = this.value; 
      
      if (mensajeTextareaEmail) {
        // Autocompleta el mensaje
        mensajeTextareaEmail.value = plantillas[valorSeleccionado];
        
        // Autocompleta el asunto
        if (valorSeleccionado === "carga") {
          asuntoInputEmail.value = "Recordatorio de Vencimiento de Carga";
        } else if (valorSeleccionado === "hidraulica") {
          asuntoInputEmail.value = "Recordatorio de Prueba Hidráulica";
        } else {
          asuntoInputEmail.value = "";
        }
      }
    });
  }

  // --- LÓGICA DE FILTRADO DE CLIENTES (NUEVO POPUP) ---
  
  const allFilterBtns = document.querySelectorAll('.filter-btn');
  const allRadioFilters = document.querySelectorAll('.filter-popup input[type="radio"]');

  // 1. Abrir/Cerrar el popup
  allFilterBtns.forEach(button => {
    button.addEventListener('click', (e) => {
      e.stopPropagation(); // Evita que el clic se propague al 'document'
      
      // Busca el popup hermano
      const popup = button.closest('.client-list-header').querySelector('.filter-popup');
      
      // Cierra otros popups que puedan estar abiertos
      document.querySelectorAll('.filter-popup').forEach(p => {
        if (p !== popup) p.style.display = 'none';
      });
      
      // Muestra/oculta este
      popup.style.display = (popup.style.display === 'block') ? 'none' : 'block';
    });
  });

  // 2. Aplicar el filtro al hacer clic en una opción (radio button)
  allRadioFilters.forEach(radio => {
    radio.addEventListener('click', function() {
      const filterValue = this.value;
      const containerPane = this.closest('.tab-pane');
      const clientItems = containerPane.querySelectorAll('.client-list .client-item');
      const popup = this.closest('.filter-popup');
      
      // Lógica de filtrado
      clientItems.forEach(item => {
        const itemStatus = item.getAttribute('data-status');
        
        if (filterValue === 'todos' || itemStatus.includes(filterValue)) {
          item.style.display = 'flex'; // Mostrar
        } else {
          item.style.display = 'none'; // Ocultar
        }
      });

      // Resetear "Seleccionar todos"
      const selectAllBtn = containerPane.querySelector('.select-all-btn');
      if (selectAllBtn) {
        selectAllBtn.textContent = 'Seleccionar todos';
      }
      
      // Ocultar el popup
      if (popup) {
        popup.style.display = 'none';
      }
    });
  });

  // 3. Cerrar popups al hacer clic afuera
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.filter-popup').forEach(popup => {
      // Si el clic NO fue dentro del popup...
      if (!popup.contains(e.target)) {
        // ...y tampoco fue en el botón que lo abre (para evitar doble clic)
        const filterBtn = popup.closest('.client-list-header').querySelector('.filter-btn');
        if (e.target !== filterBtn) {
          popup.style.display = 'none';
        }
      }
    });
  });


  // --- LÓGICA PARA CAMBIAR DE PESTAÑA (MODIFICADA) ---
  
  const tabs = document.querySelectorAll('.tab');
  const panes = document.querySelectorAll('.tab-pane');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      // 1. Quitar 'active' de todos los botones
      tabs.forEach(item => item.classList.remove('active'));
      // 2. Agregar 'active' solo al botón clickeado
      tab.classList.add('active');

      const targetDataTab = tab.getAttribute('data-tab');
      const targetPaneId = targetDataTab + '-content';    
      
      panes.forEach(pane => {
        pane.classList.remove('active');
        
        // 3. (MODIFICACIÓN) Resetear filtros al cambiar de pestaña
        const filterRadio = pane.querySelector('.filter-popup input[value="todos"]');
        if (filterRadio) {
          filterRadio.checked = true;
        }
        
        // Mostrar todos los items de nuevo
        const clientItems = pane.querySelectorAll('.client-list .client-item');
        clientItems.forEach(item => item.style.display = 'flex');
        
        // Resetear botón "Seleccionar todos"
        const selectAllBtn = pane.querySelector('.select-all-btn');
        if (selectAllBtn) {
          selectAllBtn.textContent = 'Seleccionar todos';
        }

        // Ocultar popups de filtro
        const popup = pane.querySelector('.filter-popup');
        if (popup) {
          popup.style.display = 'none';
        }
      });

      // 5. Mostrar el panel de contenido correcto
      const targetPane = document.getElementById(targetPaneId);
      if (targetPane) {
        targetPane.classList.add('active');
      }
    });
  });

  // --- LÓGICA PARA "SELECCIONAR TODOS" (MODIFICADA) ---
  
  const selectAllButtons = document.querySelectorAll('.select-all-btn');

  selectAllButtons.forEach(button => {
    button.addEventListener('click', function() {
      const container = this.closest('.client-list-container');
      const allCheckboxes = container.querySelectorAll('.client-list .client-item input[type="checkbox"]');

      // 1. (MODIFICACIÓN) Filtrar solo los checkboxes VISIBLES
      const visibleCheckboxes = [...allCheckboxes].filter(cb => {
        const item = cb.closest('.client-item');
        return item.style.display !== 'none';
      });

      // 2. Revisar si todos los VISIBLES están ya seleccionados
      const allVisibleChecked = visibleCheckboxes.every(cb => cb.checked);
      
      // 3. Decidir el nuevo estado
      const newState = !allVisibleChecked;

      // 4. (MODIFICACIÓN) Aplicar el nuevo estado solo a los VISIBLES
      visibleCheckboxes.forEach(clientCheckbox => {
        clientCheckbox.checked = newState;
      });
      
      // 5. Cambiar el texto del botón
      this.textContent = newState ? 'Deseleccionar todos' : 'Seleccionar todos';
    });
  });

  // --- Lógica para que el botón se resetee si se desmarca uno ---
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

});