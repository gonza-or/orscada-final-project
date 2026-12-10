# ORSCADA - Detección y Clasificación de Metales

Interfaz SCADA para supervisar en tiempo real un prototipo de detección y clasificación
de metales controlado por un PLC Schneider M221. El prototipo forma parte del proyecto
final de la Tecnicatura en Instrumentación y Control Industrial.

Autores: Gonzalo Ortiz, Anthony Suárez, Diego Gómez

## Qué es

El prototipo reproduce a escala de laboratorio la lógica de una celda de clasificación
industrial: transporte de piezas en cinta, detección con sensor óptico e inductivo y desvío
automático con actuadores neumáticos, todo coordinado por el PLC.

Esta interfaz es la parte de supervisión del sistema. El servidor se conecta al PLC por
Modbus TCP, lee las entradas y salidas, y las muestra en una pantalla web. Funciona en modo
solo lectura: no manda comandos ni modifica variables del PLC.

## Qué muestra la pantalla

- Contadores de piezas totales, metálicas y no metálicas
- Dibujo del proceso en tiempo real (cintas, sensores, selenoides y la pieza)
- LEDs con el estado de todas las entradas y salidas del PLC
- Log de eventos con hora (arranques, detecciones, fallos, inversión de giro)
- Alertas de inversión de giro y de pérdida de conexión con el PLC

## Cómo funciona

El navegador consulta al servidor cada 300 ms, y el servidor lee el PLC cada 200 ms.
Si la comunicación se corta, el servidor reintenta solo cada 3 segundos.

## Tabla de E/S del PLC

| Dirección | Señal | Descripción |
|-----------|-------|-------------|
| %I0.0 | SEÑAL_0 | Habilitación de inicio de ciclo (sist. neumático) |
| %I0.1 | SENSOR_OPTICO | Detección de pieza en zona de entrada |
| %I0.2 | SENSOR_INDUCTIVO | Detección de masa metálica (rechazo) |
| %I0.3 | SENSOR_FINAL | Pieza llegó al final de la línea |
| %I0.4 | SEÑAL_1 | Disponibilidad del subsistema neumático |
| %Q0.0 | CINTA1 | Motor cinta transportadora |
| %Q0.1 | CINTA2 | Motor cinta lateral |
| %Q0.2 | SELENOIDE_1 | Deflector principal (rechazo) |
| %Q0.3 | SELENOIDE_2 | Deflector lateral (vaciado) |
| %Q0.4 | INVERSION_0 | Inversión de giro de cinta |
| %Q0.5 | INVERSION_1 | Inversión de giro de cinta |
| %Q0.6 | ESTADO_OK | Flag de estado para el subsistema neumático |

## Cómo ejecutarlo

Requisitos: Node.js instalado y el PLC M221 accesible en la red.

    npm install
    npm start

Después abrir en el navegador: http://localhost:3000/global.html

La IP del PLC está en la constante IP_PLC de server.js (por defecto 192.168.1.10,
puerto Modbus 502). Si el PLC no está conectado, el servidor igual arranca y la
pantalla queda en estado "DESCONECTADO" hasta que aparezca.

## Archivos

- global.html: pantalla SCADA (HTML, CSS y JavaScript)
- server.js: servidor que lee el PLC por Modbus TCP y sirve la pantalla
- package.json: dependencias y script de arranque

## Alcance

La interfaz es de solo lectura y el prototipo es didáctico: simula la arquitectura de
clasificación industrial (sensado, decisión y actuación). Los sensores de laboratorio no
replican la tecnología de los detectores de metales industriales ni reemplazan los
procedimientos HACCP de una planta real.
