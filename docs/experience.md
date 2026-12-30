# Experiencia musical

Guitar Chords acompaña a quien practica con una guitarra en las manos. El selector sirve como diccionario inmediato. La caja acústica y la tablatura permiten explorar la misma posición con el oído y con la vista.

## Repertorio

La afinación estándar de la sexta cuerda a la primera es E2, A2, D3, G3, B3 y E4. La tabla se lee en ese orden. En la columna de trastes, `x` indica una cuerda omitida y `0` una cuerda al aire. En la de dedos, `-` indica que la mano izquierda no pisa esa cuerda. Los dedos se identifican como 1 índice, 2 medio, 3 anular y 4 meñique.

| Acorde | Posición | Trastes | Dedos |
| --- | --- | --- | --- |
| C · Do mayor | Abierta | `x32010` | `-32-1-` |
| Cm · Do menor | Cejilla en el traste 3 | `x35543` | `-13421` |
| C7 · Do séptima | Abierta | `x32310` | `-3241-` |
| D♭ · Re♭ mayor | Cejilla en el traste 4 | `x46664` | `-12341` |
| D♭m · Re♭ menor | Cejilla en el traste 4 | `x46654` | `-13421` |
| D♭7 · Re♭ séptima | Cejilla en el traste 4 | `x46464` | `-13141` |
| D · Re mayor | Abierta | `xx0232` | `---132` |
| Dm · Re menor | Abierta | `xx0231` | `---231` |
| D7 · Re séptima | Abierta | `xx0212` | `---213` |
| E♭ · Mi♭ mayor | Cejilla en el traste 6 | `x68886` | `-12341` |
| E♭m · Mi♭ menor | Cejilla en el traste 6 | `x68876` | `-13421` |
| E♭7 · Mi♭ séptima | Cejilla en el traste 6 | `x68686` | `-13141` |
| E · Mi mayor | Abierta | `022100` | `-231--` |
| Em · Mi menor | Abierta | `022000` | `-23---` |
| E7 · Mi séptima | Abierta | `020100` | `-2-1--` |
| F · Fa mayor | Cejilla en el traste 1 | `133211` | `134211` |
| Fm · Fa menor | Cejilla en el traste 1 | `133111` | `134111` |
| F7 · Fa séptima | Cejilla en el traste 1 | `131211` | `131211` |
| G♭ · Sol♭ mayor | Cejilla en el traste 2 | `244322` | `134211` |
| G♭m · Sol♭ menor | Cejilla en el traste 2 | `244222` | `134111` |
| G♭7 · Sol♭ séptima | Cejilla en el traste 2 | `242322` | `131211` |
| G · Sol mayor | Abierta | `320003` | `21---3` |
| Gm · Sol menor | Cejilla en el traste 3 | `355333` | `134111` |
| G7 · Sol séptima | Abierta | `320001` | `32---1` |
| A♭ · La♭ mayor | Cejilla en el traste 4 | `466544` | `134211` |
| A♭m · La♭ menor | Cejilla en el traste 4 | `466444` | `134111` |
| A♭7 · La♭ séptima | Cejilla en el traste 4 | `464544` | `131211` |
| A · La mayor | Abierta | `x02220` | `--123-` |
| Am · La menor | Abierta | `x02210` | `--231-` |
| A7 · La séptima | Abierta | `x02020` | `--1-2-` |
| B♭ · Si♭ mayor | Cejilla en el traste 1 | `x13331` | `-12341` |
| B♭m · Si♭ menor | Cejilla en el traste 1 | `x13321` | `-13421` |
| B♭7 · Si♭ séptima | Cejilla en el traste 1 | `x13131` | `-13141` |
| B · Si mayor | Cejilla en el traste 2 | `x24442` | `-12341` |
| Bm · Si menor | Cejilla en el traste 2 | `x24432` | `-13421` |
| B7 · Si séptima | Cejilla en el traste 2 | `x24242` | `-13141` |

Estas digitaciones son las que enseña la aplicación. Hay otras formas válidas de tocar cada acorde. La cejilla va de la quinta a la primera cuerda en Cm y las familias de Re♭, Mi♭, Si♭ y Si. Abarca las seis en Gm y las familias de Fa, Sol♭ y La♭. En cada cuerda suena el traste más alto que se pisa.

La cifra 7 indica una séptima dominante. La posición abierta de C7 omite la quinta del acorde (Sol). Los nombres de las notas siguen la escritura de cada acorde. Por ejemplo, la segunda cuerda en el cuarto traste da Mi♭ en Cm y Re♯ en B.

**Enarmonía.** Las cinco raíces alteradas se pueden mostrar como Do♯, Re♯, Fa♯, Sol♯ y La♯. El botón cambia los nombres de las notas por grado, incluida la tercera de Sol♭ menor (Si♭♭) frente a la de Fa♯ menor (La). Ambas grafías conservan la misma posición, muestras, trastes y notas MIDI.

## Crear

En [Crear](../README.md#para-crear), cada línea del cifrado es un sistema editable. Al tocar un acorde se selecciona su texto y se detiene el audio. Los demás sistemas siguen visibles. Se admiten bemoles y sostenidos mezclados. **♭** o **♯** en el selector de enarmonía unifican la escritura sin cambiar el sonido.

**Limpiar** detiene la reproducción, retira la descarga anterior y deja un sistema en blanco listo para escribir. Se conservan el título, el autor y los controles de reproducción. El mismo botón pasa a **Deshacer** y permite recuperar los sistemas anteriores, incluso incompletos, hasta que se edite el cifrado o se añada una línea.

El 4/4 precede al primer acorde sin barra intermedia. Cada sistema debe terminar en `|`. Si hay un error, **Escuchar** señala el sistema y el compás. **Corregir** enfoca el texto afectado. Ante un cierre ausente se puede elegir entre **Editar** y **Añadir barra**. La reproducción de los acordes y las descargas requieren un cifrado válido.

El cifrado resalta el acorde activo. Cambiar de sección conserva el texto y la comparación, y detiene el audio. El PDF respeta los saltos escritos, distribuye hasta cuatro compases por renglón y muestra cada posición una sola vez con sus enarmonías. Las [exportaciones de sonido y notas](audio.md#progresiones) siguen el ritmo de la reproducción.

### Batería táctil

El panel plegable aparece junto a los controles de reproducción de Crear. En horizontal, las piezas se sitúan a la izquierda y los controles de la toma a la derecha. En pantallas estrechas se apilan. Solo las piezas capturan el gesto táctil para permitir golpes simultáneos. El resto del panel permite desplazar la página.

Se puede practicar sin cifrado. Cada toma empieza con cuatro pulsos visibles y audibles. El tempo y la duración se fijan durante la grabación. El indicador superior muestra el pulso y sus cuatro subdivisiones. **Bucle** permite escuchar la batería sola desde cualquiera de los dos paneles.

- **Por capas** es el modo inicial. Al final de 1, 2 o 4 compases se vuelve al principio y se siguen grabando golpes sobre el ritmo anterior. El contador indica la vuelta y el compás. Dejar pasar una vuelta en silencio conserva las notas. **Detener** termina la toma y se puede volver a grabar encima.
- **Una vuelta** prepara un ritmo nuevo. Al completar la vuelta, una toma con golpes sustituye al ritmo anterior y empieza a sonar en bucle. **Detener** permite conservar una toma parcial. El ritmo anterior se conserva si la toma queda vacía, se cancela la precuenta o se cambia de sección durante la grabación.

### Secuenciador de batería

Una fila por pieza permite ver su número MIDI y los 16 pasos del compás. Los cuatro grupos empiezan en los pasos 1, 5, 9 y 13. En pantallas estrechas, los pulsos 3 y 4 aparecen debajo de los dos primeros. Los golpes activos llevan un punto y el cursor de reproducción resalta una columna.

Al pulsar una casilla apagada se añade el golpe. Con el ritmo detenido se escucha también la pieza. Al pulsar una casilla activa se quita solo ese golpe. Se puede editar durante la grabación, en el bucle y mientras la batería acompaña al cifrado. Las flechas recorren pasos y piezas, Inicio y Fin llevan a los extremos de la fila y Espacio o Entrar cambian la casilla.

**Seguir** muestra el compás que suena. Elegir un compás o editar un paso durante la reproducción fija la vista. Un punto en el selector identifica el compás en reproducción. Al reducir la duración se ocultan los compases posteriores y al ampliarla se recuperan. **Borrar** retira todo el ritmo, incluidos los compases ocultos. **Deshacer** recupera el patrón y la duración anteriores hasta la siguiente edición.

**Limpiar** actúa sobre los acordes. El interruptor **Acompañar cifrado** permite oír y descargar la progresión con o sin batería. El patrón se mantiene en memoria al cambiar de sección y se pierde al recargar la página.

## Decisiones de interacción

**Elección de posición.** Al elegir una nota aparecen sus tres acordes. La posición confirmada se conserva hasta seleccionar uno de ellos. Pulsar otra vez una posición activa conserva el silencio. Para repetir el sonido se usa el control de escucha.

**Guitarra vertical.** El mástil muestra cuatro trastes, o cinco en Cm y Gm. En Re♭ y La♭ se ven los trastes 3 a 6 y en Mi♭, del 5 al 8. La cejuela solo se dibuja si se ve el primer traste. Las cuerdas de la caja mantienen el mismo orden con mayor separación para tocar. Su zona táctil termina en el borde de la madera, por encima de **Escuchar** y **Arpegio**. Los indicadores de dedo, el grosor de la cuerda y el contraste de la tablatura permiten seguir una nota. La textura de cedro se concentra en la caja. El fondo marfil y las marcas en tinta oscura favorecen la lectura.

**Escucha.** Un toque aislado conserva la explicación de esa cuerda hasta la siguiente acción musical. Una cuerda omitida muestra una explicación y permanece en silencio. Un barrido horizontal recorre las cuerdas en la dirección del gesto y salta las omitidas. El desplazamiento vertical y el zoom por pellizco quedan a cargo del navegador. El botón Escuchar ofrece una alternativa al gesto continuo.

**Lectura y comparación.** La tablatura muestra la primera cuerda arriba. En celular se sitúa después del sonido. A partir de 740 píxeles CSS se coloca junto a la guitarra. La comparación acepta las 36 posiciones. Una sugerencia se incorpora únicamente al pulsarla. El orden sigue la selección y cada posición ocupa una sola columna. Los controles de navegación aparecen si el grupo supera el ancho disponible.

**Práctica en bucle.** En **Comparar**, pulsa **Practicar** para recorrer las columnas de izquierda a derecha. Cada una dura cuatro pulsos. El primer pulso marca el rasgueo y el cambio de posición en el mástil y la tablatura. La pantalla anticipa el acorde siguiente. Después de la última columna vuelve a la primera. Con una sola columna se repite el mismo acorde.

La velocidad inicial es de 72 BPM y puede cambiarse durante la práctica entre 40 y 180 BPM. **Clic** alterna el sonido del metrónomo. La cuenta visual sigue activa. **Detener** conserva la selección para el siguiente recorrido.

Puedes desplazar la página o hacer zoom sobre la caja mientras practicas. Tocar una cuerda o rasguear interrumpe el bucle. Si tienes el foco del teclado en una variante del selector, se mantiene en ella cuando el bucle cambia de acorde. Al ocultar la página se detiene el sonido y se conservan las columnas.

**Ejemplo de aprendizaje.** En Am, el anular pisa la tercera cuerda en el traste 2. Se lee 3 en el mástil, 2 en la tablatura y se oye A · La. Para pasar a C, el índice y el medio se quedan quietos. El anular se desplaza al traste 3 de la quinta cuerda. La tercera queda al aire, se lee 0 y se oye G · Sol.

## Afinador de oído

El afinador ofrece las seis cuerdas al aire independientemente de la posición elegida. Al abrirlo se detiene cualquier acorde en curso y se conserva la comparación. La caja mantiene a la izquierda la sexta cuerda. Se puede tocar la zona de madera o el nombre de la nota. La iluminación acompaña cada ataque.

| Cuerda | Nota | Frecuencia de referencia |
| --- | --- | ---: |
| 6.ª | E2 · Mi grave | 82.41 Hz |
| 5.ª | A2 · La | 110 Hz |
| 4.ª | D3 · Re | 146.83 Hz |
| 3.ª | G3 · Sol | 196 Hz |
| 2.ª | B3 · Si | 246.94 Hz |
| 1.ª | E4 · Mi agudo | 329.63 Hz |

La frecuencia que se muestra es el objetivo de afinación. La persona compara de oído la nota de referencia con su instrumento. La aplicación carece de acceso al micrófono.

**Repetir cada 2 s** puede activarse antes o después del primer toque. Si se activa mientras suena la nota, el tiempo se cuenta desde el ataque. Si ya pasaron dos segundos, la nota vuelve a sonar enseguida. Tocar otra cuerda cambia la nota e inicia un nuevo intervalo. Al desactivar el control se deja decaer la última nota. **Detener**, cerrar el diálogo u ocultar la página cancelan los sonidos, las cargas pendientes de reproducción y la repetición. Al volver, el afinador espera un nuevo toque.
