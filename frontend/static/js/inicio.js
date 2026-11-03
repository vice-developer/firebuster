document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. NAVEGACIÓN SUAVE Y SCROLL DEL HEADER (De tu script.js)
  // ==========================================
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');
      // Ignoramos #login porque ese enlace abre el modal
      if (href === '#login') return;

      const target = document.querySelector(href);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  // ==========================================
  // 2. APERTURA Y CONTROL DEL MODAL DE LOGIN
  // ==========================================
  const modal = document.getElementById('loginModal');
  const btnNavLogin = document.getElementById('btnNavLogin');
  const btnHeroLogin = document.getElementById('btnHeroLogin');
  const btnCloseModal = document.getElementById('btnCloseModal');

  function openModal() {
    if (modal) {
      modal.classList.add('active');

      // Verificar si hay token previo para mostrar aviso informativo
      const sesionExistenteDiv = document.getElementById('modalSesionExistente');
      if (sesionExistenteDiv) {
        const existingToken = localStorage.getItem('accessToken');
        sesionExistenteDiv.style.display = existingToken ? 'block' : 'none';
      }

      const emailInput = document.getElementById('modalEmail');
      if (emailInput) setTimeout(() => emailInput.focus(), 150);
    }
  }

  function closeModal() {
    if (modal) {
      modal.classList.remove('active');
    }
  }

  if (btnNavLogin) {
    btnNavLogin.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  }

  if (btnHeroLogin) {
    btnHeroLogin.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  }

  if (btnCloseModal) {
    btnCloseModal.addEventListener('click', closeModal);
  }

  // Vincular cualquier enlace que apunte a #login
  document.querySelectorAll('a[href="#login"]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  });

  // Abrir automáticamente si la URL viene con hash #login
  if (window.location.hash === '#login') {
    openModal();
  }

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#login') {
      openModal();
    }
  });

  // Cerrar al hacer clic fuera de la tarjeta
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  // Cerrar con la tecla ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
      closeModal();
    }
  });

  // ==========================================
  // 3. TOGGLE CONTRASEÑA (VER / OCULTAR)
  // ==========================================
  const passwordInput = document.getElementById('modalPassword');
  const toggleIcon = document.getElementById('modalTogglePassword');
  const eyeOpen = document.getElementById('modal-eye-open');
  const pupil = document.getElementById('modal-pupil');
  const eyeClosed = document.getElementById('modal-eye-closed');

  let visible = false;

  function togglePasswordVisibility() {
    if (!passwordInput) return;
    if (visible) {
      passwordInput.type = 'password';
      if (eyeOpen) eyeOpen.style.display = 'none';
      if (pupil) pupil.style.display = 'none';
      if (eyeClosed) eyeClosed.style.display = 'block';
      visible = false;
    } else {
      passwordInput.type = 'text';
      if (eyeOpen) eyeOpen.style.display = 'block';
      if (pupil) pupil.style.display = 'block';
      if (eyeClosed) eyeClosed.style.display = 'none';
      visible = true;
    }
  }

  if (toggleIcon) {
    toggleIcon.addEventListener('click', togglePasswordVisibility);
  }

  if (passwordInput) {
    passwordInput.type = 'password';
    if (eyeOpen) eyeOpen.style.display = 'none';
    if (pupil) pupil.style.display = 'none';
    if (eyeClosed) eyeClosed.style.display = 'block';
  }

  // ==========================================
  // 4. ENVÍO DEL FORMULARIO DE LOGIN (JWT)
  // ==========================================
  const loginForm = document.getElementById('modalLoginForm');
  const mensajeDiv = document.getElementById('modalMensaje');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('modalEmail');
      const submitBtn = loginForm.querySelector('button[type="submit"]');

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
            email: emailInput.value.trim(),
            password: passwordInput.value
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
            }, 400);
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