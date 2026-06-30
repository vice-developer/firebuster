document.addEventListener('DOMContentLoaded', () => {
    
    // --- Referencias a los elementos ---
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    const logoutBtn = document.getElementById('logout-btn');
    
    // ✅ NUEVAS REFERENCIAS
    const crearUsuarioBtn = document.getElementById('crear-usuario-btn');
    const themeBtn = document.getElementById('theme-toggle');
    const menuEtiquetas = document.getElementById('menu-etiquetas'); // <-- REFERENCIA A ETIQUETAS

    // ==========================================
    // 🌗 1. LÓGICA MODO CLARO / OSCURO (NUEVO)
    // ==========================================
    const body = document.body;
    const themeIcon = themeBtn ? themeBtn.querySelector('i') : null;

    // A. Verificar preferencia guardada al cargar la página
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'light') {
        body.classList.add('light-mode');
        if (themeIcon) {
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon'); // Cambiar a luna si es modo claro
        }
    }

    // B. Botón de cambio de tema (Click)
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            body.classList.toggle('light-mode');
            
            // Cambiar icono y guardar preferencia
            if (body.classList.contains('light-mode')) {
                localStorage.setItem('theme', 'light');
                if (themeIcon) themeIcon.classList.replace('fa-sun', 'fa-moon');
            } else {
                localStorage.setItem('theme', 'dark');
                if (themeIcon) themeIcon.classList.replace('fa-moon', 'fa-sun');
            }
        });
    }

    // ==========================================
    // 👤 2. LOGICA DE USUARIO Y ROLES (ACTUALIZADO)
    // ==========================================
    try {
        // Lee los datos guardados en el login
        const usuarioData = JSON.parse(localStorage.getItem('usuario')); 
        
        if (usuarioData && usuarioData.nombre) {
            // Actualiza el botón con el nombre
            userMenuBtn.querySelector('span').textContent = `Hola, ${usuarioData.nombre}`;
            
            // ✅ LÓGICA DE ROLES: Mostrar botones solo si es ADMIN
            if (usuarioData.rol === 'ADMIN') {
                // Muestra botón crear usuario
                if (crearUsuarioBtn) {
                    crearUsuarioBtn.classList.remove('hidden');
                    crearUsuarioBtn.style.display = 'block';
                }
                
                // Muestra pestaña de configuración de etiquetas
                if (menuEtiquetas) {
                    menuEtiquetas.classList.remove('hidden');
                    menuEtiquetas.style.display = 'block';
                }
            }
            
        } else {
            userMenuBtn.querySelector('span').textContent = 'Usuario';
        }
    } catch (e) {
        console.error("Error al cargar datos de usuario:", e);
        userMenuBtn.querySelector('span').textContent = 'Error';
    }

    // ==========================================
    // 3. INTERACTIVIDAD DEL MENÚ (SIN CAMBIOS)
    // ==========================================

    // Abrir/Cerrar el menú
    if (userMenuBtn) {
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Evita que otros clics se activen
            userMenuDropdown.classList.toggle('hidden');
        });
    }

    // Cerrar Sesión
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault(); 

            // Limpia los datos de sesión del navegador
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('usuario');
            
            // Redirige a la página de login
            // (Usamos la ruta raíz /login/ que configuramos recientemente)
            window.location.href = '/login/';
        });
    }

    // Cierra el menú si se hace clic fuera de él
    document.addEventListener('click', (e) => {
        if (userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) {
            if (!userMenuBtn.contains(e.target)) {
                userMenuDropdown.classList.add('hidden');
            }
        }
    });
});