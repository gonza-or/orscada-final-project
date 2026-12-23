const path = require('path');
const express = require('express');
const ModbusRTU = require('modbus-serial');

const IP_PLC = process.env.IP_PLC || '192.168.1.10';
const PUERTO_MODBUS = Number(process.env.PUERTO_MODBUS || 502);
const PUERTO_WEB = Number(process.env.PUERTO_WEB || 3000);
const INTERVALO_LECTURA_MS = 200;
const INTERVALO_REINTENTO_MS = 3000;
const TIMEOUT_MODBUS_MS = 1000;

const DATOS_VACIOS = {
    I0_0: false, I0_1: false, I0_2: false, I0_3: false, I0_4: false,
    Q0_0: false, Q0_1: false, Q0_2: false, Q0_3: false,
    Q0_4: false, Q0_5: false, Q0_6: false
};

const app = express();
let cliente = new ModbusRTU();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let plcConectado = false;
let datosPlc = { ...DATOS_VACIOS };
let conectando = false;
let lecturaEnCurso = false;
let lecturaId = 0;
let temporizadorReintento = null;
let temporizadorCiclo = null;

function conTiempoLimite(promesa, ms, mensaje) {
    promesa.catch(() => {});

    let temporizador = null;
    const limite = new Promise((_, reject) => {
        temporizador = setTimeout(() => {
            reject(new Error(mensaje));
        }, ms);
    });

    return Promise.race([promesa, limite]).finally(() => {
        if (temporizador !== null) {
            clearTimeout(temporizador);
        }
    });
}

function limpiarDatos() {
    datosPlc = { ...DATOS_VACIOS };
}

function cancelarReintento() {
    if (temporizadorReintento !== null) {
        clearTimeout(temporizadorReintento);
        temporizadorReintento = null;
    }
}

function programarReintento() {
    if (temporizadorReintento !== null || conectando || plcConectado) {
        return;
    }
    temporizadorReintento = setTimeout(() => {
        temporizadorReintento = null;
        conectar();
    }, INTERVALO_REINTENTO_MS);
}

function cerrarCliente(clienteActual) {
    return new Promise((resolve) => {
        if (!clienteActual) {
            resolve();
            return;
        }

        let terminado = false;
        const terminar = () => {
            if (terminado) {
                return;
            }
            terminado = true;
            resolve();
        };

        try {
            clienteActual.removeAllListeners('close');
            clienteActual.removeAllListeners('error');
        } catch (error) {
            // El cliente puede no tener puerto todavía.
        }

        const destruir = () => {
            try {
                if (typeof clienteActual.destroy === 'function') {
                    clienteActual.destroy(() => terminar());
                    setTimeout(terminar, 300);
                    return;
                }
            } catch (error) {
                // Seguir y resolver igual.
            }
            terminar();
        };

        try {
            if (clienteActual.isOpen) {
                clienteActual.close(() => destruir());
                setTimeout(destruir, 500);
                return;
            }
        } catch (error) {
            // Si close falla, se intenta destruir el socket.
        }

        destruir();
    });
}

function marcarDesconectado(motivo) {
    if (!plcConectado) {
        limpiarDatos();
        programarReintento();
        return;
    }

    plcConectado = false;
    limpiarDatos();
    lecturaEnCurso = false;
    lecturaId += 1;

    if (motivo) {
        console.log(motivo);
    }

    const clienteActual = cliente;
    cliente = new ModbusRTU();
    cerrarCliente(clienteActual).then(() => {
        programarReintento();
    });
}

function enlazarEventosCliente(clienteActual) {
    clienteActual.removeAllListeners('close');
    clienteActual.removeAllListeners('error');

    clienteActual.on('close', () => {
        if (cliente === clienteActual && plcConectado) {
            marcarDesconectado('Se cerró la conexión con el PLC - reintento en 3 s');
        }
    });

    clienteActual.on('error', (error) => {
        if (cliente === clienteActual && plcConectado) {
            marcarDesconectado('Error de socket: ' + error.message + ' - reintento en 3 s');
        }
    });
}

async function conectar() {
    if (conectando || plcConectado) {
        return;
    }

    conectando = true;
    cancelarReintento();
    console.log('Conectando al PLC ' + IP_PLC + ':' + PUERTO_MODBUS + ' ...');

    const clienteAnterior = cliente;
    cliente = new ModbusRTU();
    await cerrarCliente(clienteAnterior);

    const clienteActual = cliente;

    try {
        await clienteActual.connectTCP(IP_PLC, { port: PUERTO_MODBUS });
        if (cliente !== clienteActual) {
            return;
        }
        clienteActual.setID(1);
        clienteActual.setTimeout(TIMEOUT_MODBUS_MS);
        enlazarEventosCliente(clienteActual);
        plcConectado = true;
        console.log('Conectado al PLC M221');
    } catch (error) {
        plcConectado = false;
        limpiarDatos();
        console.log('Error de conexión: ' + error.message + ' - reintento en 3 s');
        await cerrarCliente(clienteActual);
        if (cliente === clienteActual) {
            cliente = new ModbusRTU();
        }
        programarReintento();
    } finally {
        conectando = false;
    }
}

async function leerPlc() {
    if (!plcConectado || lecturaEnCurso) {
        return;
    }

    lecturaEnCurso = true;
    const idActual = ++lecturaId;
    const clienteActual = cliente;

    try {
        const datos = await conTiempoLimite(
            clienteActual.readCoils(10, 17),
            TIMEOUT_MODBUS_MS + 200,
            'Timeout de lectura'
        );
        if (!plcConectado || cliente !== clienteActual || idActual !== lecturaId) {
            return;
        }

        datosPlc = {
            I0_0: datos.data[0], I0_1: datos.data[1], I0_2: datos.data[2],
            I0_3: datos.data[3], I0_4: datos.data[4],
            Q0_0: datos.data[10], Q0_1: datos.data[11], Q0_2: datos.data[12],
            Q0_3: datos.data[13], Q0_4: datos.data[14], Q0_5: datos.data[15],
            Q0_6: datos.data[16]
        };
    } catch (error) {
        if (cliente === clienteActual) {
            console.log('Error leyendo el PLC: ' + error.message);
            marcarDesconectado('Sin lectura del PLC - reintento en 3 s');
        }
    } finally {
        if (idActual === lecturaId) {
            lecturaEnCurso = false;
        }
    }
}

function cicloLectura() {
    leerPlc().finally(() => {
        temporizadorCiclo = setTimeout(cicloLectura, INTERVALO_LECTURA_MS);
    });
}

app.get('/api/plc', (pedido, respuesta) => {
    respuesta.json({ connected: plcConectado, ts: Date.now(), ...datosPlc });
});

app.get('/', (pedido, respuesta) => {
    respuesta.redirect('/global.html');
});

conectar();
cicloLectura();

app.listen(PUERTO_WEB, () => {
    console.log('Servidor web listo en http://localhost:' + PUERTO_WEB + '/global.html');
});
