// Servidor del SCADA - Proyecto final de automatización industrial
// Se conecta al PLC M221 por Modbus TCP y sirve la pantalla global.html

const express = require('express');
const ModbusRTU = require('modbus-serial');

// Dirección del PLC en la red local
const IP_PLC = '192.168.1.10';
const PUERTO_MODBUS = 502;

const app = express();
const cliente = new ModbusRTU();

// Sirve los archivos de la carpeta (global.html, etc.)
app.use(express.json());
app.use(express.static(__dirname));

let plcConectado = false;

// Última lectura de entradas y salidas del PLC
let datosPlc = {
    I0_0: false, I0_1: false, I0_2: false, I0_3: false, I0_4: false,
    Q0_0: false, Q0_1: false, Q0_2: false, Q0_3: false,
    Q0_4: false, Q0_5: false, Q0_6: false
};

// Intenta conectarse al PLC. Si falla, reintenta cada 3 segundos.
function conectar() {
    console.log('Conectando al PLC ' + IP_PLC + ':' + PUERTO_MODBUS + ' ...');

    cliente.connectTCP(IP_PLC, { port: PUERTO_MODBUS })
        .then(() => {
            cliente.setID(1);
            cliente.setTimeout(1000);
            plcConectado = true;
            console.log('Conectado al PLC M221');
        })
        .catch((error) => {
            plcConectado = false;
            console.log('Error de conexión: ' + error.message + ' - reintento en 3 s');
            setTimeout(conectar, 3000);
        });
}

// Lee las entradas y salidas del PLC por Modbus.
// Las entradas %I y salidas %Q del M221 se leen como coils desde la dirección 10.
function leerPlc() {
    if (!plcConectado) {
        return;
    }

    cliente.readCoils(10, 17, (error, datos) => {
        if (error) {
            console.log('Error leyendo el PLC: ' + error.message);
            plcConectado = false;
            setTimeout(conectar, 3000);
            return;
        }

        datosPlc = {
            I0_0: datos.data[0], I0_1: datos.data[1], I0_2: datos.data[2],
            I0_3: datos.data[3], I0_4: datos.data[4],
            Q0_0: datos.data[10], Q0_1: datos.data[11], Q0_2: datos.data[12],
            Q0_3: datos.data[13], Q0_4: datos.data[14], Q0_5: datos.data[15],
            Q0_6: datos.data[16]
        };
    });
}

// La pantalla consulta este endpoint cada 300 milisegundos
app.get('/api/plc', (pedido, respuesta) => {
    respuesta.json({ connected: plcConectado, ts: Date.now(), ...datosPlc });
});

// Arranque: conecto el PLC y empiezo a leerlo cada 200 milisegundos
conectar();
setInterval(leerPlc, 200);

app.listen(3000, () => {
    console.log('Servidor web listo en http://localhost:3000/global.html');
});
