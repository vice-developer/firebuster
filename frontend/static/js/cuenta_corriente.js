document.addEventListener("DOMContentLoaded", () => {
  // Obtener elementos
  const ingresos = document.getElementById('ingresosValor');
  const gastos = document.getElementById('gastosValor');
  const balance = document.getElementById('balance');

  // Convertir texto a número (quitando $, puntos de miles y espacios)
  const valorIngresos = parseFloat(
    ingresos.textContent.replace(/\./g, '').replace(',', '.').replace('$','').trim()
  );
  const valorGastos = parseFloat(
    gastos.textContent.replace(/\./g, '').replace(',', '.').replace('$','').trim()
  );

  // Aplicar colores fijos a ingresos y gastos
  ingresos.classList.add('green');
  gastos.classList.add('red');

  // Calcular balance
  const valorBalance = valorIngresos - valorGastos;

  // Mostrar balance con formato de miles
  balance.textContent = '$ ' + valorBalance.toLocaleString('es-AR');

  // Aplicar color dinámico según valor
  if (valorBalance > 0) {
    balance.classList.add('green');
    balance.classList.remove('red');
  } else if (valorBalance < 0) {
    balance.classList.add('red');
    balance.classList.remove('green');
  } else {
    // Balance cero, color neutro
    balance.classList.remove('green', 'red');
    balance.style.color = '#fff';
  }
});
