document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('config-form');
    const mensajeDiv = document.getElementById('mensaje');
    const btnToggleFields = document.getElementById('btn-toggle-fields');
    const fieldsSelector = document.getElementById('fields-selector');
    const btnVistaPrevia = document.getElementById('btn-vista-previa'); 
    const toggleCheckboxes = document.querySelectorAll('.switch-wrapper input[type="checkbox"][data-toggle-field]');
    
    // --- SEGURIDAD ---
    const token = localStorage.getItem('accessToken');
    const usuarioDataStr = localStorage.getItem('usuario');
    const usuarioData = usuarioDataStr ? JSON.parse(usuarioDataStr) : null;

    // Desactivamos la validación nativa del navegador para evitar el error "is not focusable"
    if (form) {
        form.noValidate = true;
    }

    if (!token) {
        console.error("⚠️ No se encontró el token de acceso.");
        if (mensajeDiv) {
            mensajeDiv.style.color = '#ff8a8a';
            mensajeDiv.innerText = '❌ Error: No iniciaste sesión.';
        }
    }

    // --- 1. BOTÓN VISTA PREVIA PDF ---
    if (btnVistaPrevia) {
        btnVistaPrevia.addEventListener('click', () => {
            const urlVistaPrevia = 'http://127.0.0.1:8000/api/etiquetas/vista-previa/';
            window.open(urlVistaPrevia, '_blank');
        });
    }

    // --- 2. MOSTRAR/OCULTAR SELECCIONADOR DE CAMPOS ---
    if (btnToggleFields && fieldsSelector) {
        btnToggleFields.addEventListener('click', () => {
            fieldsSelector.classList.toggle('hidden');
        });
    }

    // --- 3. VISIBILIDAD DE LOS CAMPOS EN EL CANVAS (SWITCHES) ---
    const toggleFieldVisibility = (fieldName, isVisible) => {
        const element = document.querySelector(`.draggable[data-field="${fieldName}"]`);
        if (element) {
            element.style.display = isVisible ? 'block' : 'none';
        }
    };

    // Agregar evento a cada interruptor de visibilidad
    toggleCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const fieldName = e.target.getAttribute('data-toggle-field');
            const isVisible = e.target.checked;
            toggleFieldVisibility(fieldName, isVisible);
        });

        // Configurar estado inicial de visibilidad en el canvas
        const fieldName = checkbox.getAttribute('data-toggle-field');
        toggleFieldVisibility(fieldName, checkbox.checked);
    });

    // --- 4. VISTA PREVIA VISUAL (DRAG & DROP) ---
    const container = document.getElementById('preview-container');
    const draggables = document.querySelectorAll('.draggable');
    const anchoInput = document.getElementById('ancho_cm');
    const altoInput = document.getElementById('alto_cm');
    const imagenInput = document.getElementById('imagen_fondo');

    function actualizarPosicionesVisuales() {
        if (!anchoInput || !altoInput) return;
        const anchoCm = parseFloat(anchoInput.value) || 10;
        const altoCm = parseFloat(altoInput.value) || 15;

        draggables.forEach(el => {
            const fieldName = el.getAttribute('data-field');
            const inputX = document.getElementById(`coord_${fieldName}_x`);
            const inputY = document.getElementById(`coord_${fieldName}_y`);

            if (inputX && inputY && inputX.value !== "" && inputY.value !== "") {
                const xCm = parseFloat(inputX.value);
                const yCm = parseFloat(inputY.value);

                const leftPercent = (xCm / anchoCm) * 100;
                const topPercent = 100 - ((yCm / altoCm) * 100);

                el.style.left = `${leftPercent}%`;
                el.style.top = `${topPercent}%`;
            }
        });
    }

    if (anchoInput && altoInput) {
        anchoInput.addEventListener('input', actualizarPosicionesVisuales);
        altoInput.addEventListener('input', actualizarPosicionesVisuales);
    }

    if (imagenInput) {
        imagenInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const url = URL.createObjectURL(this.files[0]);
                container.style.backgroundImage = `url(${url})`;
                if (mensajeDiv) {
                    mensajeDiv.style.color = '#f1c40f';
                    mensajeDiv.innerText = '⚠️ Imagen cargada visualmente. Recordá presionar GUARDAR.';
                }
            }
        });
    }

    // Lógica de Arrastre
    let activeDrag = null;
    let startX, startY, initialLeft, initialTop;

    draggables.forEach(el => {
        el.addEventListener('mousedown', (e) => {
            activeDrag = el;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = parseFloat(el.style.left) || 0;
            initialTop = parseFloat(el.style.top) || 0;
            el.style.cursor = 'grabbing';
        });
    });

    document.addEventListener('mousemove', (e) => {
        if (!activeDrag || !container) return;
        const rect = container.getBoundingClientRect();

        const dx = ((e.clientX - startX) / rect.width) * 100;
        const dy = ((e.clientY - startY) / rect.height) * 100;

        let newLeft = initialLeft + dx;
        let newTop = initialTop + dy;

        newLeft = Math.max(0, Math.min(newLeft, 100));
        newTop = Math.max(0, Math.min(newTop, 100));

        activeDrag.style.left = `${newLeft}%`;
        activeDrag.style.top = `${newTop}%`;

        const fieldName = activeDrag.getAttribute('data-field');
        const anchoCm = parseFloat(anchoInput.value) || 10;
        const altoCm = parseFloat(altoInput.value) || 15;

        const xCm = (newLeft / 100) * anchoCm;
        const yCm = ((100 - newTop) / 100) * altoCm;

        const inputX = document.getElementById(`coord_${fieldName}_x`);
        const inputY = document.getElementById(`coord_${fieldName}_y`);
        if(inputX) inputX.value = xCm.toFixed(2);
        if(inputY) inputY.value = yCm.toFixed(2);
    });

    document.addEventListener('mouseup', () => {
        if (activeDrag) activeDrag.style.cursor = 'grab';
        activeDrag = null;
    });

    // --- 5. CARGAR Y GUARDAR ---
    async function cargarConfiguracion() {
        if (!token) return;
        try {
            const response = await fetch('http://127.0.0.1:8000/api/etiquetas/config/', {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                for (let key in data) {
                    const input = document.getElementById(key);
                    if (input && input.type !== 'file') input.value = data[key];
                }
                if (data.imagen_fondo && container) {
                    container.style.backgroundImage = `url(http://127.0.0.1:8000${data.imagen_fondo})`;
                }
                actualizarPosicionesVisuales();
            }
        } catch (error) {
            console.error("Error al cargar:", error);
        }
    }

    cargarConfiguracion();

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!token) {
                alert("No tenés permiso para guardar. Iniciá sesión nuevamente.");
                return;
            }

            mensajeDiv.style.color = '#ccc';
            mensajeDiv.innerText = 'Guardando diseño... ⏳';

            const formData = new FormData(form);
            
            if (imagenInput && imagenInput.files.length === 0) {
                formData.delete('imagen_fondo');
            }

            try {
                const response = await fetch('http://127.0.0.1:8000/api/etiquetas/config/', {
                    method: 'PUT',
                    headers: { 
                        'Authorization': `Bearer ${token}` 
                    },
                    body: formData
                });

                if (response.ok) {
                    mensajeDiv.style.color = '#4CAF50';
                    mensajeDiv.innerText = '✅ Diseño guardado exitosamente.';
                    setTimeout(() => { if(mensajeDiv) mensajeDiv.innerText = ''; }, 5000);
                } else {
                    const errorData = await response.json();
                    console.error("Error del servidor:", errorData);
                    mensajeDiv.style.color = '#ff8a8a';
                    mensajeDiv.innerText = '❌ Error: ' + (errorData.detail || 'Verificá los datos');
                }
            } catch (error) {
                console.error('Error de red:', error);
                mensajeDiv.style.color = '#ff8a8a';
                mensajeDiv.innerText = '❌ Error de conexión con el servidor.';
            }
        });
    }
});