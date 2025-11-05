document.addEventListener('DOMContentLoaded', () => {
    
    // --- Referencias a los elementos del menú ---
    const userMenuBtn = document.getElementById('user-menu-btn');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    const logoutBtn = document.getElementById('logout-btn');

    // --- 1. Cargar nombre de usuario (Mi sugerencia) ---
    try {
        // Lee los datos guardados en el login
        const usuarioData = JSON.parse(localStorage.getItem('usuario')); 
        if (usuarioData && usuarioData.nombre) {
            // Actualiza el botón con el nombre
            userMenuBtn.querySelector('span').textContent = `Hola, ${usuarioData.nombre}`;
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
            e.stopPropagation(); // Evita que otros clics se activen
            userMenuDropdown.classList.toggle('hidden');
        });
    }

    // --- 3. Lógica para CERRAR SESIÓN ---
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault(); // Evita que el enlace '#' navegue

            // Limpia los datos de sesión del navegador
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('usuario');
            
            // Redirige a la página de login
            // (Asegúrate de que '/login/' sea la URL correcta)
            window.location.href = '/usuarios/login/';
        });
    }

    // --- 4. Cierra el menú si se hace clic fuera de él ---
    document.addEventListener('click', (e) => {
        if (userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) {
            if (!userMenuBtn.contains(e.target)) {
                userMenuDropdown.classList.add('hidden');
            }
        }
    });
});
