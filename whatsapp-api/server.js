const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;

// Inicializamos el cliente de WhatsApp
// LocalAuth guarda la sesión localmente para no tener que escanear el QR cada vez
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { 
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'] 
    }
});

let isReady = false;
let qrCodeString = null;

// Evento: Generación de QR (cuando no hay sesión guardada)
client.on('qr', (qr) => {
    qrCodeString = qr;
    console.log('----------------------------------------------------');
    console.log('🤖 ESCANEA ESTE CÓDIGO QR CON TU WHATSAPP PARA INICIAR:');
    console.log('----------------------------------------------------');
    qrcode.generate(qr, { small: true });
});

// Evento: Autenticado con éxito
client.on('authenticated', () => {
    console.log('✅ Autenticado con éxito en WhatsApp!');
    qrCodeString = null; // Ya no necesitamos el QR
});

// Evento: Cliente Listo
client.on('ready', () => {
    console.log('🚀 Cliente de WhatsApp LISTO para enviar mensajes!');
    isReady = true;
});

// Evento: Desconectado
client.on('disconnected', (reason) => {
    console.log('❌ WhatsApp Desconectado. Razón:', reason);
    isReady = false;
});

// === RUTAS DEL API EXPRESS ===

// 1. Estado y QR
app.get('/status', (req, res) => {
    if (isReady) {
        return res.json({ status: 'READY', message: 'WhatsApp está listo y conectado.' });
    } else if (qrCodeString) {
        return res.json({ status: 'AWAITING_QR', qr: qrCodeString });
    } else {
        return res.json({ status: 'INITIALIZING', message: 'Cargando cliente...' });
    }
});

// 2. Enviar Mensaje
app.post('/send', async (req, res) => {
    if (!isReady) {
        return res.status(503).json({ error: 'WhatsApp client is not ready yet.' });
    }

    const { phone, message } = req.body;

    if (!phone || !message) {
        return res.status(400).json({ error: 'Falta el teléfono o el mensaje.' });
    }

    try {
        // Limpiamos el número de cualquier símbolo (ej. +54 9 11... -> 54911...)
        const cleanPhone = phone.replace(/\D/g, ''); 
        
        // WhatsApp Web actual exige validar el número primero para obtener su ID interno (LID)
        const numberId = await client.getNumberId(cleanPhone);
        
        if (!numberId) {
            console.error(`El número ${cleanPhone} no está registrado en WhatsApp.`);
            return res.status(404).json({ error: 'El número no es válido o no tiene WhatsApp.' });
        }

        // Enviamos el mensaje al ID oficial que nos devuelve WhatsApp (_serialized)
        const response = await client.sendMessage(numberId._serialized, message);
        res.json({ success: true, messageId: response.id.id });

    } catch (error) {
        console.error('Error enviando mensaje:', error);
        res.status(500).json({ error: 'Error interno enviando el mensaje.' });
    }
});

// Iniciamos el cliente de WhatsApp en segundo plano
client.initialize();

// Levantamos el servidor Express
app.listen(PORT, () => {
    console.log(`📡 Servidor WhatsApp API escuchando en http://localhost:${PORT}`);
});
