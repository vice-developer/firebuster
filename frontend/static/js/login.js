document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. VERIFICAR SESIÓN PREVIA ACTIVA
  // ==========================================
  const sesionExistenteDiv = document.getElementById('sesionExistente');
  const existingToken = localStorage.getItem('accessToken');
  if (sesionExistenteDiv && existingToken) {
    sesionExistenteDiv.style.display = 'flex';
  }

  // ==========================================
  // 2. TOGGLE CONTRASEÑA (VER / OCULTAR)
  // ==========================================
  const passwordInput = document.getElementById('password');
  const toggleIcon = document.getElementById('togglePassword');
  const eyeOpen = document.getElementById('eye-open');
  const pupil = document.getElementById('pupil');
  const eyeClosed = document.getElementById('eye-closed');

  let isPasswordVisible = false;

  function togglePasswordVisibility() {
    if (!passwordInput) return;
    if (isPasswordVisible) {
      passwordInput.type = 'password';
      if (eyeOpen) eyeOpen.style.display = 'none';
      if (pupil) pupil.style.display = 'none';
      if (eyeClosed) eyeClosed.style.display = 'block';
      isPasswordVisible = false;
    } else {
      passwordInput.type = 'text';
      if (eyeOpen) eyeOpen.style.display = 'block';
      if (pupil) pupil.style.display = 'block';
      if (eyeClosed) eyeClosed.style.display = 'none';
      isPasswordVisible = true;
    }
  }

  if (toggleIcon) {
    toggleIcon.addEventListener('click', togglePasswordVisibility);
  }

  // Estado inicial: contraseña oculta
  if (passwordInput) {
    passwordInput.type = 'password';
    if (eyeOpen) eyeOpen.style.display = 'none';
    if (pupil) pupil.style.display = 'none';
    if (eyeClosed) eyeClosed.style.display = 'block';
  }

  // Auto-foco en email
  const emailInput = document.getElementById('email');
  if (emailInput && !existingToken) {
    setTimeout(() => emailInput.focus(), 150);
  }

  // ==========================================
  // 3. ENVÍO DEL FORMULARIO DE LOGIN (JWT)
  // ==========================================
  const form = document.getElementById('loginForm');
  const mensajeDiv = document.getElementById('mensaje');
  const submitBtn = document.getElementById('btnSubmitLogin');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const emailVal = emailInput ? emailInput.value.trim() : '';
      const passwordVal = passwordInput ? passwordInput.value : '';

      if (!emailVal || !passwordVal) {
        if (mensajeDiv) {
          mensajeDiv.style.color = '#ef4444';
          mensajeDiv.innerText = 'Por favor complete todos los campos.';
        }
        return;
      }

      if (mensajeDiv) {
        mensajeDiv.style.color = '#ffffff';
        mensajeDiv.innerText = 'Conectando con el servidor...';
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Ingresando...';
      }

      try {
        const response = await fetch("http://" + window.location.hostname + ":8000/api/login/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: emailVal,
            password: passwordVal
          })
        });

        const data = await response.json();

        if (response.ok) {
          if (mensajeDiv) {
            mensajeDiv.style.color = '#10b981';
            mensajeDiv.innerText = 'Login exitoso ✅ Redirigiendo...';
          }

          const tokenRecibido = data.access || data.token;

          if (tokenRecibido) {
            localStorage.setItem("accessToken", tokenRecibido);
            if (data.refresh) localStorage.setItem("refreshToken", data.refresh);
            if (data.usuario) localStorage.setItem("usuario", JSON.stringify(data.usuario));

            setTimeout(() => {
              window.location.href = "/dashboard/";
            }, 350);
          } else {
            if (mensajeDiv) {
              mensajeDiv.style.color = '#ef4444';
              mensajeDiv.innerText = 'Error: El servidor no envió credenciales válidas.';
            }
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.innerText = 'Ingresar';
            }
          }
        } else {
          const errorMsg = data.detail || data.error || "Credenciales inválidas.";
          if (mensajeDiv) {
            mensajeDiv.style.color = '#ef4444';
            mensajeDiv.innerText = 'Error: ' + errorMsg;
          }
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Ingresar';
          }
        }
      } catch (error) {
        console.error("Error de conexión:", error);
        if (mensajeDiv) {
          mensajeDiv.style.color = '#ef4444';
          mensajeDiv.innerText = 'Error de conexión con el backend (:8000)';
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = 'Ingresar';
        }
      }
    });
  }
});