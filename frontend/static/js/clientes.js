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