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

El navegador consulta al servidor cada 300 ms, y el servidor lee el PLC cada 200 ms,
esperando a que termine cada lectura antes de lanzar la siguiente.
Si la comunicación se corta, el servidor cierra la conexión anterior y reintenta
solo cada 3 segundos.

Mientras no hay una lectura válida, la pantalla muestra `SIN DATOS` en el estado
y deja los LEDs y actuadores sin valor. No marca `FALLO` ni el borde de alarma
hasta que el PLC está en línea y `%Q0.6` indica un fallo real.

Los contadores de piezas se calculan en el navegador a partir de los flancos de
los sensores óptico e inductivo, con un antirrebote corto, y se guardan en el
almacenamiento local de esa pantalla. No son contadores del PLC: si se recarga
la página se conservan en el mismo navegador; en otro navegador empiezan de cero.
Los pulsos que ocurren mientras no hay comunicación pueden no contarse.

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

El servidor no lee las bobinas Modbus con la misma numeración que `%I0.x` / `%Q0.x`.
Hace una lectura de 17 bobinas a partir de la dirección 10:

- entradas: bobinas 10 a 14, que la pantalla muestra como `%I0.0` a `%I0.4`
- salidas: bobinas 20 a 26, que la pantalla muestra como `%Q0.0` a `%Q0.6`

El programa del PLC no está en este repositorio, así que aquí solo se documenta
el mapeo que usa `server.js`. La indicación de giro invertido de la pantalla
sigue mirando `%Q0.4`.

## Cómo ejecutarlo

Requisitos: Node.js instalado y el PLC M221 accesible en la red.

    npm install
    npm start

Después abrir en el navegador: http://localhost:3000/global.html

La IP del PLC está en la constante IP_PLC de server.js (por defecto 192.168.1.10,
puerto Modbus 502). También se pueden usar las variables de entorno `IP_PLC`,
`PUERTO_MODBUS` y `PUERTO_WEB`. Si el PLC no está conectado, el servidor igual
arranca y la pantalla queda en estado "DESCONECTADO" hasta que aparezca.

Las librerías de la pantalla (Tailwind, SweetAlert2, GSAP y las fuentes) están
incluidas en `public/vendor`, así que la interfaz puede arrancar sin internet.

## Archivos

- public/global.html: pantalla SCADA (HTML, CSS y JavaScript)
- public/vendor: librerías y fuentes locales de la pantalla
- server.js: servidor que lee el PLC por Modbus TCP y sirve solo la carpeta `public`
- package.json: dependencias y script de arranque

## Alcance

La interfaz es de solo lectura y el prototipo es didáctico: simula la arquitectura de
clasificación industrial (sensado, decisión y actuación). Los sensores de laboratorio no
replican la tecnología de los detectores de metales industriales ni reemplazan los
procedimientos HACCP de una planta real.
