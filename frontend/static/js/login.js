document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // 🌗 LÓGICA MODO CLARO / OSCURO (LOGIN)
    // ==========================================
    const themeBtn = document.getElementById('theme-toggle-login');
    const themeIcon = themeBtn ? themeBtn.querySelector('i') : null;
    const body = document.body;

    // 1. Verificar preferencia al cargar
    const currentTheme = localStorage.getItem('theme');
    if (currentTheme === 'light') {
        body.classList.add('light-mode');
        if (themeIcon) {
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon');
        }
    }

    // 2. Botón Toggle
    if (themeBtn) {
        themeBtn.addEventListener('click', () => {
            body.classList.toggle('light-mode');
            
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
    // (RESTO DE TU CÓDIGO DE LOGIN EXISTENTE)
    // ==========================================
    const form = document.getElementById("loginForm");
    // ... (sigue con el resto de tu login.js que ya funcionaba) ...
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.getElementById('togglePassword');
    const eyeOpen = document.getElementById('eye-open');
    const pupil = document.getElementById('pupil');
    const eyeClosed = document.getElementById('eye-closed');
    const mensajeDiv = document.getElementById("mensaje");

    let visible = false;

    function togglePassword() {
        if (visible) {
            passwordInput.type = 'password';
            eyeOpen.style.display = 'none';
            pupil.style.display = 'none';
            eyeClosed.style.display = 'block';
            visible = false;
        } else {
            passwordInput.type = 'text';
            eyeOpen.style.display = 'block';
            pupil.style.display = 'block';
            eyeClosed.style.display = 'none';
            visible = true;
        }
    }

    if (toggleIcon) {
        toggleIcon.addEventListener('click', togglePassword);
    }
    
    if (passwordInput) {
        passwordInput.type = 'password';
        if (eyeOpen) eyeOpen.style.display = 'none';
        if (pupil) pupil.style.display = 'none';
        if (eyeClosed) eyeClosed.style.display = 'block';
    }

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            mensajeDiv.innerText = "Conectando...";

            try {
                const response = await fetch("http://127.0.0.1:8000/api/login/", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: emailInput.value,
                        password: passwordInput.value
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    mensajeDiv.innerText = "Login exitoso ✅";
                    const tokenRecibido = data.access || data.token;

                    if (tokenRecibido) {
                        localStorage.setItem("accessToken", tokenRecibido);
                        if (data.refresh) localStorage.setItem("refreshToken", data.refresh);
                        if (data.usuario) localStorage.setItem("usuario", JSON.stringify(data.usuario));
                        window.location.href = "/clientes/"; 
                    } else {
                        mensajeDiv.innerText = "Error: El servidor no envió credenciales.";
                    }

                } else {
                    const errorMsg = data.detail || data.error || "Credenciales inválidas";
                    mensajeDiv.innerText = "Error: " + errorMsg;
                }
            } catch (error) {
                console.error("Error de conexión:", error);
                mensajeDiv.innerText = "Error de conexión al backend";
            }
        });
    }
});