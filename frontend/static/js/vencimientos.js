document.addEventListener('DOMContentLoaded', () => {

    // 🔐 1. SEGURIDAD
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    // ==========================================
    // 🚀 2. CARGA DE DATOS (FORECAST)
    // ==========================================
    async function cargarDatos() {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };

            const response = await fetch("http://" + window.location.hostname + ":8000/api/matafuegos/metricas/vencimientos-anuales/", { headers });

            if (response.status === 401) {
                alert("Sesión expirada.");
                window.location.href = "/login/";
                return;
            }

            if (!response.ok) {
                throw new Error("Error en la respuesta del servidor");
            }

            const data = await response.json();
            renderizarGrafico(data);

        } catch (error) {
            console.error("Error:", error);
            alert("Error de conexión al cargar proyecciones.");
        }
    }

    cargarDatos();

    // ==========================================
    // 🧠 3. RENDERIZAR GRÁFICO (CHART.JS)
    // ==========================================
    function renderizarGrafico(data) {
        const ctx = document.getElementById('forecastChart');
        if (!ctx) return;

        // Formatear etiquetas de los meses (ej: "2026-04" -> "Abr 2026")
        const mesesNombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
        
        const labels = data.map(item => {
            const parts = item.mes.split('-');
            const year = parts[0];
            const month = parseInt(parts[1], 10) - 1;
            return `${mesesNombres[month]} ${year}`;
        });

        const valores = data.map(item => item.total);

        // Detectar si estamos en modo oscuro o claro para los colores de las fuentes
        const isDarkMode = !document.body.classList.contains('light-mode');
        const textColor = isDarkMode ? '#ffffff' : '#333333';
        const gridColor = isDarkMode ? '#444444' : '#dddddd';

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Matafuegos a Vencer',
                    data: valores,
                    backgroundColor: 'rgba(230, 0, 0, 0.7)', // Rojo Firebuster translúcido
                    borderColor: 'rgba(230, 0, 0, 1)',
                    borderWidth: 2,
                    borderRadius: 5,
                    hoverBackgroundColor: 'rgba(255, 51, 51, 0.9)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: textColor,
                            font: { size: 14 }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.85)',
                        titleFont: { size: 16 },
                        bodyFont: { size: 14, weight: 'bold' },
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                const index = context.dataIndex;
                                const total = context.parsed.y;
                                const detalle = data[index].detalle_tipos || {};
                                
                                const lineas = [`Total: ${total} equipo${total !== 1 ? 's' : ''}`];
                                
                                // Agregar desglose por tipo si hay más de un tipo o si hay datos
                                const tipos = Object.keys(detalle);
                                if (tipos.length > 0) {
                                    lineas.push('─────────────────');
                                    tipos.forEach(tipo => {
                                        const cant = detalle[tipo];
                                        lineas.push(`${tipo}: ${cant} equipo${cant !== 1 ? 's' : ''}`);
                                    });
                                }
                                
                                return lineas;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: textColor },
                        grid: { display: false }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: textColor,
                            stepSize: 1 // Para que no muestre decimales
                        },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

});