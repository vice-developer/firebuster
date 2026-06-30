document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
        window.location.href = "/login/";
        return;
    }

    try {
        const response = await fetch("http://" + window.location.hostname + ":8000/api/portada/dashboard-stats/", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                alert("Sesión expirada. Por favor, inicie sesión nuevamente.");
                window.location.href = "/login/";
                return;
            }
            throw new Error("Error al obtener datos del dashboard");
        }

        const data = await response.json();
        renderDashboard(data);

    } catch (error) {
        console.error("Error:", error);
        alert("No se pudieron cargar los datos del dashboard.");
    }
});

function renderDashboard(data) {
    // 1. KPIs
    document.getElementById("kpi-clientes").textContent = data.total_clientes;
    document.getElementById("kpi-matafuegos").textContent = data.total_matafuegos;
    document.getElementById("kpi-vencidos").textContent = data.matafuegos_vencidos;

    // Formatear moneda para la caja
    const formatter = new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 0
    });
    document.getElementById("kpi-caja").textContent = formatter.format(data.balance_caja);

    // 2. Gráfico de Torta (Estado Matafuegos)
    const ctxEstado = document.getElementById('chartEstado').getContext('2d');
    new Chart(ctxEstado, {
        type: 'doughnut',
        data: {
            labels: ['Vigentes', 'Vencidos'],
            datasets: [{
                data: [data.matafuegos_vigentes, data.matafuegos_vencidos],
                backgroundColor: ['#2ecc71', '#e74c3c'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                title: { display: true, text: 'Estado del Parque de Matafuegos' }
            }
        }
    });

    // 3. Gráfico de Barras (Proyección Vencimientos)
    const labels = data.proyeccion_vencimientos.map(item => item.mes);
    const values = data.proyeccion_vencimientos.map(item => item.cantidad);

    const ctxProyeccion = document.getElementById('chartProyeccion').getContext('2d');
    new Chart(ctxProyeccion, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Vencimientos Previstos',
                data: values,
                backgroundColor: '#3498db',
                borderColor: '#2980b9',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 } }
            },
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Proyección de Vencimientos (Próximos 6 meses)' }
            }
        }
    });
}
