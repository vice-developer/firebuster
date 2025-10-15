document.addEventListener("DOMContentLoaded", function () {
  const searchInput = document.getElementById("searchInput");
  const rows = document.querySelectorAll("#tablaMatafuegos tbody tr");

  // Buscador en la tabla
  if (searchInput) {
    searchInput.addEventListener("keyup", function () {
      let filter = this.value.toLowerCase();

      rows.forEach(row => {
        let text = row.innerText.toLowerCase();
        row.style.display = text.includes(filter) ? "" : "none";
      });
    });
  }

  // Botón "Nuevo Matafuego"
  const nuevoBtn = document.getElementById("nuevoBtn");
  if (nuevoBtn) {
    nuevoBtn.addEventListener("click", function () {
      window.location.href = "/matafuegos/nuevo/";
    });
  }

  // ===============================
  // Resaltar filas según vencimiento
  // ===============================
  const hoy = new Date();

  rows.forEach(row => {
    const vtoCarga = new Date(row.cells[6].innerText);
    const vtoPH = new Date(row.cells[8].innerText);

    // Vencido: rojo si alguna fecha pasó
    if (vtoCarga < hoy || vtoPH < hoy) {
      row.classList.add("red");
    } 
    // Próximo a vencer: amarillo si menos de 60 días
    else if ((vtoCarga - hoy) / (1000*60*60*24) < 60 || (vtoPH - hoy) / (1000*60*60*24) < 60) {
      row.classList.add("yellow");
    } 
    // Vigente: verde
    else {
      row.classList.add("green");
    }
  });
});
