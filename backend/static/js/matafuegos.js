document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("searchInput");
  const rows = document.querySelectorAll("#tablaMatafuegos tbody tr");

  // === BUSCADOR ===
  if (searchInput) {
    searchInput.addEventListener("keyup", function () {
      const filter = this.value.toLowerCase();
      rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(filter) ? "" : "none";
      });
    });
  }

  // === MODAL ===
  const modal = document.getElementById("nuevo-matafuego-modal");
  const nuevoBtn = document.getElementById("nuevoBtn");
  const cancelBtn = document.getElementById("cancel-btn");
  const form = document.getElementById("nuevo-matafuego-form");

  if (nuevoBtn && modal && cancelBtn && form) {
    nuevoBtn.addEventListener("click", (e) => {
      e.preventDefault();
      modal.style.display = "flex";
    });

    cancelBtn.addEventListener("click", (e) => {
      e.preventDefault();
      modal.style.display = "none";
    });

    window.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.style.display = "none";
      }
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      alert("✅ Matafuego agregado (modo demo sin conexión a base de datos)");
      form.reset();
      modal.style.display = "none";
    });
  }
});
