// Búsqueda simple en la tabla
const searchInput = document.getElementById('search');
const table = document.getElementById('clientes-table').getElementsByTagName('tbody')[0];

searchInput.addEventListener('input', () => {
    const filter = searchInput.value.toLowerCase();
    for (let row of table.rows) {
        const text = row.cells[1].textContent.toLowerCase();
        row.style.display = text.includes(filter) ? '' : 'none';
    }
});

// Modal flotante
const nuevoBtn = document.getElementById("btn-nuevo-cliente");
const modal = document.getElementById("nuevo-cliente-modal");  // <-- CORREGIDO
const cancelBtn = document.getElementById("cancel-btn");

nuevoBtn.addEventListener("click", () => {
    modal.style.display = "flex";  // mostrar modal
});

cancelBtn.addEventListener("click", () => {
    modal.style.display = "none";  // cerrar modal
});

