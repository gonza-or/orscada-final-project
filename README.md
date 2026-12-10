# 🥩 ORSCADA — SCADA de Supervisión · Clasificadora Cárnica

Interfaz web de supervisión (SCADA) para un **prototipo de clasificación automática a escala de laboratorio**, controlado por un **PLC Schneider Modicon M221** y monitoreado en tiempo real vía **Modbus TCP**.

**Proyecto Final — Tecnicatura en Instrumentación y Control Industrial**

> Autores: Gonzalo Ortiz · Anthony Suárez · Diego Gómez

---

## 📋 Sobre el proyecto

El prototipo reproduce, a escala didáctica, la lógica de una celda de clasificación industrial del sector cárnico: **transporte de piezas → detección (sensores óptico e inductivo) → desvío automático** mediante actuadores neumáticos, con inversión de giro para el vaciado de rechazos y coordinación con un subsistema neumático de carga y descarga.

Esta interfaz fue desarrollada como aporte complementario al sistema de control: supervisa **todas las variables del proceso** sin intervenir en la lógica del PLC (**modo solo lectura**), respetando el principio de separación entre capa de control y capa de supervisión.

## ⚙️ ¿Qué hace la interfaz?

- 📊 **Contadores en tiempo real**: total de piezas, metálicas y no metálicas.
- 🎬 **Animación del proceso**: cintas, sensores, selenoides, deflector y la pieza moviéndose por la línea.
- 💡 **Panel completo de E/S**: LEDs binarios de todas las entradas y salidas del M221.
- 📝 **Log de eventos** con marca de tiempo (arranques, detecciones, fallos, inversión de giro).
- 🚨 **Alertas**: inversión de giro activada y pérdida de comunicación con el PLC.
- 🔁 **Reconexión automática** al PLC ante cortes de comunicación.

## 🏗️ Arquitectura

```
┌────────────┐     HTTP/JSON      ┌─────────────┐   Modbus TCP    ┌──────────────┐
│  Navegador │ ◄───────────────► │  server.js  │ ◄─────────────► │  PLC M221    │
│  (SCADA)   │   cada 300 ms     │  (Express)  │   cada 200 ms   │ 192.168.1.10 │
└────────────┘                   └─────────────┘    puerto 502    └──────────────┘
```

- **`server.js`**: servidor Node.js que se conecta al PLC por Modbus TCP, lee cíclicamente las entradas `%I` y salidas `%Q`, y expone el estado en `/api/plc`. Si la conexión se corta, reintenta solo cada 3 segundos.
- **`global.html`**: pantalla SCADA servida por el mismo servidor. Consulta `/api/plc` cada 300 ms y actualiza la interfaz.

## 🔌 Tabla de E/S del PLC M221

| Dirección | Señal | Descripción |
|-----------|-------|-------------|
| `%I0.0` | `SEÑAL_0` | Habilitación de inicio de ciclo (sist. neumático) |
| `%I0.1` | `SENSOR_OPTICO` | Detección de pieza en zona de entrada |
| `%I0.2` | `SENSOR_INDUCTIVO` | Detección de masa metálica (rechazo) |
| `%I0.3` | `SENSOR_FINAL` | Pieza llegó al final de la línea |
| `%I0.4` | `SEÑAL_1` | Disponibilidad del subsistema neumático |
| `%Q0.0` | `CINTA1` | Motor cinta transportadora |
| `%Q0.1` | `CINTA2` | Motor cinta lateral |
| `%Q0.2` | `SELENOIDE_1` | Deflector principal (rechazo) |
| `%Q0.3` | `SELENOIDE_2` | Deflector lateral (vaciado) |
| `%Q0.4` | `INVERSION_0` | Inversión de giro de cinta |
| `%Q0.5` | `INVERSION_1` | Inversión de giro de cinta |
| `%Q0.6` | `ESTADO_OK` | Flag de estado enviado al subsistema neumático |

## 🚀 Cómo ejecutarlo

**Requisitos**: [Node.js](https://nodejs.org) instalado y el PLC M221 accesible en la red.

```bash
# 1. Instalar las dependencias
npm install

# 2. Configurar la IP del PLC (opcional)
#    Por defecto el servidor apunta a 192.168.1.10:502
#    Se cambia en la constante IP_PLC de server.js

# 3. Levantar el servidor
npm start
```

Abrir en el navegador: **http://localhost:3000/global.html**

> Sin el PLC conectado, el servidor arranca igual y la pantalla muestra "DESCONECTADO" con reintento automático cada 3 s. Ideal para probar la interfaz en cualquier máquina.

## 📁 Estructura del repositorio

```
orscada-final-project/
├── global.html    → Pantalla SCADA (HTML + CSS + JS)
├── server.js      → Servidor Node.js (Express + Modbus TCP)
├── package.json   → Dependencias y scripts
└── README.md
```

## 🧰 Tecnologías

| Componente | Tecnología |
|------------|------------|
| Control | PLC Schneider Modicon M221 (lógica Ladder) |
| Comunicación | Modbus TCP (puerto 502) |
| Servidor | Node.js + Express |
| Cliente | HTML, CSS, JavaScript |

## ⚠️ Alcance y limitaciones

La interfaz opera en **modo lectura exclusiva**: no envía comandos ni modifica variables del PLC. El prototipo es un sistema didáctico que simula la arquitectura de clasificación industrial (sensado → decisión → actuación); los sensores de laboratorio no replican la tecnología electromagnética calibrada de los detectores industriales de metales, ni el sistema reemplaza los procedimientos HACCP/BRCGS/IFS de una planta real.
