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
    // 👤 2. LÓGICA DE USUARIO Y ROLES (ROBUSTA & SINCRONIZADA)
    // ==========================================
    function aplicarPermisosRol(usuario) {
        if (!usuario) return;

        // Nombre para el menú de usuario
        const nombreMostrar = usuario.nombre || (usuario.email ? usuario.email.split('@')[0] : 'Usuario');
        if (userMenuBtn) {
            const spanText = userMenuBtn.querySelector('span');
            if (spanText) spanText.textContent = `Hola, ${nombreMostrar}`;
        }

        // Detección de rol tolerante a mayúsculas, minúsculas o flags
        const rolNormalizado = (usuario.rol || '').trim().toUpperCase();
        const esAdmin = rolNormalizado === 'ADMIN' || usuario.is_staff === true || usuario.is_superuser === true;

        if (esAdmin) {
            // MOSTRAR EXCLUSIVAMENTE AL ADMIN
            if (crearUsuarioBtn) {
                crearUsuarioBtn.classList.remove('hidden');
                crearUsuarioBtn.style.display = 'block';
            }
            if (navPapelera) {
                navPapelera.classList.remove('hidden');
                navPapelera.style.display = 'flex';
            }
        } else {
            // OCULTAR ESTRICTAMENTE AL OPERADOR Y OTROS ROLES
            if (crearUsuarioBtn) {
                crearUsuarioBtn.classList.add('hidden');
                crearUsuarioBtn.style.display = 'none';
            }
            if (navPapelera) {
                navPapelera.classList.add('hidden');
                navPapelera.style.display = 'none';
            }
        }
    }

    // A. Aplicación inmediata desde caché local para renderizado instantáneo
    try {
        const cachedUser = JSON.parse(localStorage.getItem('usuario'));
        if (cachedUser) {
            aplicarPermisosRol(cachedUser);
        }
    } catch (e) {
        console.warn("No se pudo leer usuario de localStorage:", e);
    }

    // B. Sincronización en segundo plano con el backend para verificar el rol real de la DB
    const token = localStorage.getItem('accessToken');
    if (token) {
        fetch('http://' + window.location.hostname + ':8000/api/usuarios/me/', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        })
        .then(res => {
            if (res.ok) return res.json();
            throw new Error('Token expirado o inválido');
        })
        .then(userData => {
            if (userData) {
                localStorage.setItem('usuario', JSON.stringify(userData));
                aplicarPermisosRol(userData);
            }
        })
        .catch(err => {
            console.warn("Sincronización de usuario con backend:", err.message);
        });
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
            
            // Redirige a la página de inicio (Landing Page)
            window.location.href = '/';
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