const passwordInput = document.getElementById('password');
const toggleIcon = document.getElementById('togglePassword');
const eyeOpen = document.getElementById('eye-open');
const pupil = document.getElementById('pupil');
const eyeClosed = document.getElementById('eye-closed');

// Estado inicial: ocultar contraseña (ojo cerrado)
let visible = false;
passwordInput.type = 'password';
eyeOpen.style.display = 'none';
pupil.style.display = 'none';
eyeClosed.style.display = 'block';

function togglePassword() {
  if (visible) {
    // Ocultar contraseña
    passwordInput.type = 'password';
    eyeOpen.style.display = 'none';
    pupil.style.display = 'none';
    eyeClosed.style.display = 'block';
    visible = false;
  } else {
    // Mostrar contraseña
    passwordInput.type = 'text';
    eyeOpen.style.display = 'block';
    pupil.style.display = 'block';
    eyeClosed.style.display = 'none';
    visible = true;
  }
}

// Evento click en el SVG
toggleIcon.addEventListener('click', togglePassword);

// Si el navegador autocompleta la contraseña (superuser u otro),
// forzamos que quede oculta al cargar
window.addEventListener('DOMContentLoaded', () => {
  passwordInput.type = 'password';
  eyeOpen.style.display = 'none';
  pupil.style.display = 'none';
  eyeClosed.style.display = 'block';
  visible = false;
});
