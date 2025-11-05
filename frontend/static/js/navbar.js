document.addEventListener('DOMContentLoaded', () => {
    
    // --- Referencias a los elementos del menú ---
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    const logoutBtn = document.getElementById('logout-btn');
    const crearUsuarioBtn = document.getElementById('crear-usuario-btn');

    // --- 1. Cargar nombre de usuario Y MOSTRAR OPCIONES DE ADMIN ---
    try {
        const usuarioData = JSON.parse(localStorage.getItem('usuario')); 
        
        if (usuarioData && usuarioData.nombre) {
            userMenuBtn.querySelector('span').textContent = `Hola, ${usuarioData.nombre}`;
            
            if (usuarioData.rol === 'ADMIN') {
                if (crearUsuarioBtn) {
                    crearUsuarioBtn.classList.remove('hidden');
                }
            }
            
        } else {
            userMenuBtn.querySelector('span').textContent = 'Usuario';
        }
    } catch (e) {
        console.error("Error al cargar datos de usuario:", e);
        userMenuBtn.querySelector('span').textContent = 'Error';
    }

    // --- 2. Lógica para ABRIR/CERRAR el menú ---
    if (userMenuBtn) {
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation(); 
            userMenuDropdown.classList.toggle('hidden');
        });
    }

    // --- 3. Lógica para CERRAR SESIÓN ---
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault(); 
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('usuario');
            window.location.href = '/usuario/login/'; 
        });
    }

    // --- 4. Cierra el menú si se hace clic fuera ---
    document.addEventListener('click', (e) => {
        if (userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) {
            if (!userMenuBtn.contains(e.target)) {
                userMenuDropdown.classList.add('hidden');
            }
        }
    });
});