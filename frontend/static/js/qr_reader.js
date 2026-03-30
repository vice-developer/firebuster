// c:\Users\sjd01\OneDrive\Escritorio\FIREBUSTER_code\firebuster\frontend\static\js\qr_reader.js
document.addEventListener("DOMContentLoaded", function () {
    const token = localStorage.getItem("accessToken");
    if (!token) {
        window.location.href = "/login/";
        return;
    }

    let allClientes = [];
    let allMatafuegos = [];
    let html5QrCode = null;

    const resultCard = document.getElementById("result-card");
    const statusMsg = document.getElementById("reader-status");
    const btnScanAgain = document.getElementById("btn-scan-again");

    async function cargarDatosParaQR() {
        try {
            statusMsg.textContent = "Sincronizando base de datos...";
            const headers = { 'Authorization': `Bearer ${token}` };
            const [resC, resM] = await Promise.all([
                fetch("http://" + window.location.hostname + ":8000/api/clientes/", { headers }),
                fetch("http://" + window.location.hostname + ":8000/api/matafuegos/", { headers })
            ]);

            if (!resC.ok || !resM.ok) throw new Error("API Error");

            allClientes = await resC.json();
            allMatafuegos = await resM.json();

            statusMsg.textContent = "Apoya permisos de cámara y apunte al QR.";
            iniciarScanner();

        } catch (e) {
            console.error(e);
            statusMsg.textContent = "Error al conectar con la base de datos.";
        }
    }

    function iniciarScanner() {
        if (!html5QrCode) {
            html5QrCode = new Html5Qrcode("reader");
        }

        statusMsg.textContent = "Iniciando cámara trasera...";
        html5QrCode.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 250, height: 250 } },
            onScanSuccess,
            onScanFailure
        ).then(() => {
            statusMsg.textContent = "Cámara activa. Apunte al QR.";
        }).catch(err => {
            console.error(err);
            statusMsg.textContent = "Error al iniciar cámara: Dale permisos.";
        });
    }

    function formatearFecha(fecha) {
        if (!fecha || fecha === '---') return '---';
        const parts = fecha.split('-');
        if (parts.length >= 2) return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
        return fecha;
    }

    function onScanSuccess(decodedText, decodedResult) {
        // Ocultamos completamente el panel de la cámara al instante
        const cameraPanel = document.querySelector('.qr-camera-panel');
        if (cameraPanel) cameraPanel.classList.add("hidden");

        // Pausamos el escáner verdaderamente
        if (html5QrCode && html5QrCode.getState() === 2) {
            html5QrCode.pause(true);
        }

        statusMsg.textContent = "Buscando en sistema...";

        const textoLimpio = decodedText.trim().toLowerCase();

        // Criterio de búsqueda: por numero_serie exacto, o por el ID en la db
        const mf = allMatafuegos.find(m =>
            (m.numero_serie && m.numero_serie.toLowerCase() === textoLimpio) ||
            (m.id_matafuego && m.id_matafuego.toString() === textoLimpio)
        );

        if (mf) {
            const cliente = allClientes.find(c => c.id === mf.cliente);
            mostrarResultados(mf, cliente);
            statusMsg.textContent = "¡Equipo encontrado!";
        } else {
            // Si lee un código inválido, mostramos la cámara de nuevo
            const cameraPanel = document.querySelector('.qr-camera-panel');
            if (cameraPanel) cameraPanel.classList.remove("hidden");

            statusMsg.textContent = `❌ Etiqueta '${decodedText}' no registrada en la Base de Datos.`;

            // Rehabilita el lector pasados 3.5 segundos
            setTimeout(() => {
                if (html5QrCode && html5QrCode.getState() === 3 && resultCard.classList.contains("hidden")) {
                    html5QrCode.resume();
                }
                statusMsg.textContent = "Escaneando...";
            }, 3500);
        }
    }

    function onScanFailure(error) {
        // Ignorado intencionalmente (es un error emitido en cada frame del video donde no hay QR)
    }

    function mostrarResultados(mf, cliente) {
        document.getElementById("res-cliente").textContent = cliente ? `${cliente.nombre} ${cliente.apellido}` : "Desconocido";
        document.getElementById("res-serie").textContent = mf.numero_serie || "N/A";

        const spanCarga = document.getElementById("res-vto-carga");
        spanCarga.textContent = formatearFecha(mf.vto_carga);
        aplicarColorVencimiento(spanCarga, mf.vto_carga);

        const spanPH = document.getElementById("res-vto-ph");
        spanPH.textContent = formatearFecha(mf.vto_ph);
        aplicarColorVencimiento(spanPH, mf.vto_ph);

        document.getElementById("res-ubicacion").textContent = mf.ubicacion || "Sin ubicación declarada";
        document.getElementById("res-obs").textContent = mf.observaciones || "S/O";

        resultCard.classList.remove("hidden");
    }

    function aplicarColorVencimiento(elemento, fechaStr) {
        elemento.className = ""; // Reset
        if (!fechaStr) return;

        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const f = new Date(fechaStr + "T00:00:00");
        const diff = (f - hoy) / 86400000;

        if (diff < 0) {
            elemento.classList.add("status-red");
        } else if (diff <= 30) {
            elemento.classList.add("status-yellow");
        } else {
            elemento.classList.add("status-green");
        }
    }

    btnScanAgain.addEventListener("click", () => {
        resultCard.classList.add("hidden"); // Ocultamos tarjeta de detalles

        const cameraPanel = document.querySelector('.qr-camera-panel');
        if (cameraPanel) cameraPanel.classList.remove("hidden"); // Volvemos a mostrar la cámara

        statusMsg.textContent = "Cámara activa. Apunte al QR.";

        if (html5QrCode && html5QrCode.getState() === 3) { // 3 = Paused
            html5QrCode.resume();
        }
    });

    // Iniciar flujo principal
    cargarDatosParaQR();
});
