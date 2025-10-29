// Cambio de pestañas con fade
const tabs = document.querySelectorAll('.tab');
const porVencerContainer = document.getElementById('porVencerContainer');
const vencidosContainer = document.getElementById('vencidosContainer');

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    if (tab.dataset.tab === 'porVencer') {
      vencidosContainer.style.opacity = 0;
      setTimeout(() => {
        vencidosContainer.style.display = 'none';
        porVencerContainer.style.display = '';
        setTimeout(() => porVencerContainer.style.opacity = 1, 10);
      }, 200);
    } else {
      porVencerContainer.style.opacity = 0;
      setTimeout(() => {
        porVencerContainer.style.display = 'none';
        vencidosContainer.style.display = '';
        setTimeout(() => vencidosContainer.style.opacity = 1, 10);
      }, 200);
    }
  });
});

// Toggle de subtablas
document.addEventListener('click', function(e) {
  if (e.target && e.target.classList.contains('flecha')) {
    const fila = e.target.closest('tr');           
    let siguiente = fila.nextElementSibling;

    // Alternar todas las subtablas de esa fila principal
    const mostrar = siguiente.style.display === 'none';
    while (siguiente && siguiente.classList.contains('detalles')) {
      siguiente.style.display = mostrar ? '' : 'none';
      siguiente = siguiente.nextElementSibling;
    }

    // Rotar flecha
    e.target.style.transform = mostrar ? 'rotate(180deg)' : 'rotate(0deg)';
  }
});
