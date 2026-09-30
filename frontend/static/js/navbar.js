document.addEventListener('DOMContentLoaded', () => {
    
    // --- Referencias a los elementos ---
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    const logoutBtn = document.getElementById('logout-btn');
    
    // ✅ NUEVAS REFERENCIAS
    const crearUsuarioBtn = document.getElementById('crear-usuario-btn');
    const navPapelera = document.getElementById('nav-papelera');
    const themeBtn = document.getElementById('theme-toggle');
    
    // Referencias para Sidebar Móvil
    const openSidebarBtn = document.getElementById('open-sidebar');
    const closeSidebarBtn = document.getElementById('close-sidebar');
    const mainSidebar = document.getElementById('main-sidebar');
    const desktopToggleBtn = document.getElementById('desktop-toggle');

    // ==========================================
    // 🌗 0. LÓGICA DE COLAPSO DESKTOP (NUEVO)
    // ==========================================
    if (desktopToggleBtn && mainSidebar) {
        // Restaurar preferencia
        if (localStorage.getItem('sidebar_collapsed') === 'true') {
            mainSidebar.classList.add('collapsed');
            document.body.classList.add('sidebar-collapsed');
        }

        desktopToggleBtn.addEventListener('click', () => {
            mainSidebar.classList.toggle('collapsed');
            document.body.classList.toggle('sidebar-collapsed');
            
            // Guardar preferencia
            const isCollapsed = mainSidebar.classList.contains('collapsed');
            localStorage.setItem('sidebar_collapsed', isCollapsed ? 'true' : 'false');
        });
    }

    // ==========================================
    // 🌗 1. LÓGICA MODO CLARO / OSCURO (NUEVO)
    // ==========================================
    const body = document.body;
    const themeIcon = themeBtn ? themeBtn.querySelector('i') : null;
    const themeText = themeBtn ? themeBtn.querySelector('.nav-text') : null;

    // A. Verificar preferencia guardada al cargar la página
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'light') {
        body.classList.add('light-mode');
        if (themeIcon) {
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon'); // Cambiar a luna si es modo claro
        }
        if (themeText) themeText.textContent = "Modo Oscuro";
    } else {
        if (themeText) themeText.textContent = "Modo Claro";
    }

    // B. Botón de cambio de tema (Click)
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            body.classList.toggle('light-mode');
            
            // Cambiar icono y guardar preferencia
            if (body.classList.contains('light-mode')) {
                localStorage.setItem('theme', 'light');
                if (themeIcon) themeIcon.classList.replace('fa-sun', 'fa-moon');
                if (themeText) themeText.textContent = "Modo Oscuro";
            } else {
                localStorage.setItem('theme', 'dark');
                if (themeIcon) themeIcon.classList.replace('fa-moon', 'fa-sun');
                if (themeText) themeText.textContent = "Modo Claro";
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
            
            // ✅ LÓGICA DE ROLES: Mostrar accesos SOLO si es ADMIN; ocultar estrictamente para OPERADOR
            if (usuarioData.rol === 'ADMIN') {
                if (crearUsuarioBtn) {
                    crearUsuarioBtn.classList.remove('hidden');
                    crearUsuarioBtn.style.display = 'block';
                }
                if (navPapelera) {
                    navPapelera.classList.remove('hidden');
                    navPapelera.style.display = 'flex';
                }
            } else {
                // Rol OPERADOR u otro rol: Ocultar de manera definitiva
                if (crearUsuarioBtn) {
                    crearUsuarioBtn.classList.add('hidden');
                    crearUsuarioBtn.style.display = 'none';
                }
                if (navPapelera) {
                    navPapelera.classList.add('hidden');
                    navPapelera.style.display = 'none';
                }
            }
            
        } else {
            userMenuBtn.querySelector('span').textContent = 'Usuario';
            if (crearUsuarioBtn) crearUsuarioBtn.style.display = 'none';
            if (navPapelera) navPapelera.style.display = 'none';
        }
    } catch (e) {
        console.error("Error al cargar datos de usuario:", e);
        userMenuBtn.querySelector('span').textContent = 'Error';
        if (crearUsuarioBtn) crearUsuarioBtn.style.display = 'none';
        if (navPapelera) navPapelera.style.display = 'none';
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

    // ==========================================
    // 4. LÓGICA DE SIDEBAR MÓVIL (NUEVO)
    // ==========================================
    if (openSidebarBtn && mainSidebar) {
        openSidebarBtn.addEventListener('click', () => {
            mainSidebar.classList.add('open');
        });
    }

    if (closeSidebarBtn && mainSidebar) {
        closeSidebarBtn.addEventListener('click', () => {
            mainSidebar.classList.remove('open');
        });
    }
});