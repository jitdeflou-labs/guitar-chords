# Validación de Guitar Chords

Esta guía separa las comprobaciones que se deben repetir con cada cambio de los resultados históricos de las versiones 0.2.0 y 0.1.0.

## Cómo repetir las comprobaciones del proyecto

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm run typecheck
pnpm run build
pnpm run preview --port 4173 --strictPort
```

El catálogo se contrasta con una transcripción independiente en `tests/music.test.mjs`. Las comprobaciones de selección y comparación están en `tests/practice.test.mjs`. El archivo `tests/practice-loop.test.mjs` simula el reloj y la salida de audio para comprobar el pulso, el rasgueo, la repetición y la cancelación. En `tests/samples.test.mjs` se revisan la afinación, la caché y las grabaciones de ambas codificaciones. `tests/tuner.test.mjs` verifica las seis referencias y los ciclos de repetición con un reloj simulado. Para revisar los archivos de audio por separado, ejecuta `shasum -a 256 -c docs/audio.sha256`.

El archivo `tests/interaction.test.mjs` contrasta la guía con la primera cuerda que suena y simula eventos del selector, los gestos y la visibilidad de la página. En `tests/distribution-manifest.test.mjs` se verifican las rutas, el orden y las sumas del [inventario de distribución](deployment.md#3-comparar-las-distribuciones). Repite también los recorridos siguientes en el navegador para comprobar el foco real, los destinos táctiles y la señal de audio.

## Comprobaciones de la versión actual

- **Catálogo.** Recorre las doce raíces en el selector principal y en **Añadir acorde**. Contrasta las tres opciones de cada nota con la [tabla de posiciones](experience.md). En Cm comprueba la cejilla de cinco cuerdas en el tercer traste, las marcas en el quinto y el Mi♭ de la segunda cuerda. En B, la misma altura de la segunda cuerda debe figurar como Re♯.
- **Enarmonía.** En Sol♭ menor comprueba Si♭♭. Alterna a Fa♯ menor, comprueba La y contrasta trastes, muestras y notas MIDI. Alterna durante la comparación y la práctica. En Mi♭, verifica que el mástil muestre del traste 5 al 8.
- **Crear.** Pegar `C | Am |` y `Dm G7 | C |` en dos líneas. Tocar G7 y comprobar que se selecciona en el segundo sistema. Probar **+ Sistema**, Enter y Retroceso sobre una línea vacía. Verificar el seguimiento, la detención al editar, el regreso desde Explorar y las grafías b, #, ♭ y ♯.
- **Limpiar.** Durante la reproducción, pulsar **Limpiar** una vez. Comprobar que se detiene el audio y queda un único sistema vacío con el cursor activo. Verificar que se conserven título, autor y tempo. Pulsar **Deshacer** y contrastar todas las líneas. Repetir con un borrador incompleto. Al escribir tras limpiar debe desaparecer **Deshacer**.
- **Corrección.** Quitar la barra final y pulsar **Escuchar**. Verificar que se indiquen el sistema 2 y el compás 4 y que **Editar** enfoque el cierre. Volver a pulsar **Escuchar** y comprobar que **Añadir barra** lo complete. Probar también un acorde inválido, dos barras contiguas y los límites de 4 acordes y 64 compases. Con errores se deben bloquear la reproducción y las descargas.
- **Compases.** Contrastar los saltos de sistema en pantalla y PDF con uno, cinco y ocho compases. Verificar el 4/4 seguido del primer acorde sin barra intermedia, el cierre sencillo de cada sistema intermedio y la doble barra final. Activar **Repetir** y comprobar los dos puntos en ambas vistas. Desactivar la repetición durante una vuelta y comprobar que termine al llegar al cierre.
- **Arpegio.** Probar `D | Am E | E7 C Dm | F Fm F7 E7 |` a 40, 83 y 180 BPM. Comprobar dos notas por pulso y el bajo en cada cambio. En el tercer compás, verificar el reparto 1 + 1 + 2 en **Arpegio** y tres partes iguales en **Rasgueo**.
- **Metrónomo en Crear.** Al cargar la página debe estar activado. Comprueba cuatro clics por compás con acento en el primero, incluso con tres acordes en el compás. Silencia y reactiva el clic durante un bucle sin interrumpir la guitarra. Si falla la carga del clic, debe mostrarse un aviso y continuar la progresión.
- **Batería táctil.** En horizontal, tocar las siete piezas y comprobar los dos platos y los dos toms por separado. Pulsar Kick y Hi-hat a la vez y verificar un ataque por pieza. Usar también teclado y comprobar el desplazamiento fuera de las piezas. Repetir sin cifrado.
- **Por capas.** Probar 1, 2 y 4 compases a 40, 83 y 180 BPM. Con el metrónomo activo y silenciado, verificar cuatro pulsos de entrada solo al inicio. Tocar durante la precuenta y comprobar que ese golpe queda fuera. Grabar Kick, añadir Snare en la siguiente vuelta, dejar otra vacía y añadir Hi-hat. Comprobar que se sigue grabando hasta **Detener** y que se puede reanudar sobre las capas anteriores. Adelantar un golpe al primer paso de la vuelta siguiente y descartar un ataque doble. Revisar también `tests/drums.test.mjs`.
- **Una vuelta.** Comprobar la entrada automática al bucle de escucha al terminar la toma. Detener antes del final para conservar los golpes. Repetir con una toma vacía y una precuenta cancelada para comprobar que se mantiene el patrón anterior.
- **Secuenciador.** Empezar sin cifrado ni toma. Activar dos piezas en el mismo paso y quitar una. Corregir una casilla durante el bucle. Confirmar que las demás piezas y el cursor continúan a tiempo. Comprobar los pasos 1 y 16 de cada compás, la selección manual, **Seguir**, el cambio de 4 a 1 y de vuelta a 4, **Borrar** y **Deshacer**. Repetir con flechas, Inicio, Fin, Espacio y Entrar. En pantalla estrecha, verificar las dos mitades de ocho pasos, el desplazamiento vertical y el tamaño de texto al 200 %.
- **Laboratorio de rasgueos.** En **Patrón**, usar `D | Am E | E7 C Dm | F Fm F7 E7 |` a 40, 83 y 180 BPM. Alternar los tres ejercicios, editar durante la escucha y comprobar que cada flecha usa las cuerdas del acorde activo en el orden indicado. Contrastar un paso sin ataque con ×, que apaga el sonido. Verificar tres partes iguales en el tercer compás y el regreso al primer paso al repetir.
- **Cuadrícula compartida.** Probar 1, 2 y 4 compases. Añadir una semicorchea intermedia en cada pista y comprobar que 1/8 queda bloqueado hasta retirar las dos. Probar **Seguir**, acortar y ampliar, y cambiar de modo durante una grabación por capas. Verificar que **Vaciar compás** solo retire el rasgueo visible y que **Borrar** y **Deshacer** de batería respeten la guitarra. Repetir con teclado, pantalla estrecha e iPad horizontal.
- **Mezcla del laboratorio.** Usar `D |` a 120 BPM con **A pulso**, bombo en 1 y caja en 2. Comparar la mezcla y cada pista por separado. Comprobar 2 segundos en WAV y 3840 pulsos MIDI a 960 por negra, con 16 notas de guitarra en el canal 1 y 2 golpes en el canal 10 cuando ambos están activos. Con ambas pistas apagadas, verificar el clic, el seguimiento y la disponibilidad del PDF. Detener y comprobar que no queda sonido ni cursor.
- **Acompañamiento.** Probar el ritmo solo y junto al cifrado. Editar una pieza al escuchar la mezcla y comprobar que la guitarra continúa. Contrastar la primera y la última subdivisión al repetir. Verificar que **Acompañar cifrado** controla la escucha, el WAV y el MIDI sin clic exportado. Comparar el canal 10 con los pasos editados y comprobar que el canal 1 se conserva. Cambiar de sección y comprobar que el sonido se detiene y se conserva la toma.
- **Descargas.** Contrasta la duración del WAV con el tempo, importa el MIDI y compara los ataques. Usa los tres modos. Incluso con repetición y metrónomo activos, comprueba que ambos archivos contienen una vuelta sin clic. Comprueba en el PDF los diagramas, la numeración y un título con acentos. Repite con las dos grafías de un acorde y un cifrado de varias páginas. Revisa también `tests/song.test.mjs`, `tests/composer.test.mjs` y `tests/chart.test.mjs`.
- **Práctica.** Añade varias posiciones a **Comparar**. Al pulsar **Practicar**, comprueba que el recorrido comience en la primera columna, que haya un rasgueo cada cuatro pulsos y que el último compás vuelva al primero. Repite con una sola columna y con **Sonar al cambiar** activado. Debe haber un solo rasgueo por compás.
- **Controles.** Prueba 40, 72 y 180 BPM, incluido un cambio en plena reproducción. Silencia y vuelve a activar el clic. Verifica que la cuenta visual coincida con los cambios de acorde. Comprueba que **Detener** conserve las columnas y que ocultar la página interrumpa el audio.
- **Cambio de pestaña.** Prueba la práctica, el arpegio y el afinador con repetición. Cambia de pestaña mientras suenan y durante una carga lenta. Al volver, deben seguir las columnas, sin nuevos ataques ni repetición. Si la página ya figura como oculta al iniciar, comprueba que perder el foco de la ventana también la silencie. Pasar el foco a otro control dentro de la página visible debe conservar la reproducción.
- **Gestos.** Con Am y D en bucle, desplaza la página verticalmente desde la caja y después desde la tablatura. Prueba también el zoom por pellizco. El compás debe continuar sin notas manuales. Toca una cuerda o rasguea horizontalmente y verifica que la práctica se detenga y suene solo el gesto elegido.
- **Teclado.** Inicia Am y D a 40 BPM. Durante Am, vuelve al botón de la variante menor del selector principal con Mayús + Tab. Si WebKit omite los botones en macOS, prueba Opción + Mayús + Tab. En el siguiente compás el botón debe conservar el foco visible y decir Dm. Pulsa Entrar y comprueba que se selecciona Dm. Repite con el foco en el control de velocidad y verifica que se mantiene allí.
- **Guía.** En D, Dm y D7, compara la guía rápida, la lección, las dos × y el silencio de las cuerdas sexta y quinta. Verifica que el rasgueo empiece en la cuarta. Contrasta Am desde la quinta y E desde la sexta.
- **Carga.** Simula una descarga lenta y detén la práctica antes de que termine. Comprueba que la guitarra permanezca en silencio. Bloquea únicamente `assets/audio/click.wav` y verifica que la guitarra y la cuenta visual sigan funcionando.
- **iPad en horizontal.** En Safari, comprueba que los números de las seis cuerdas queden dentro de la madera y que tanto **Escuchar** como **Arpegio** reciban pulsaciones en el centro y cerca de los extremos.
- **Vista previa de enlaces.** Comprueba que el HTML inicial contenga el título, la descripción y las URL absolutas de la página y de la imagen. Verifica que el JPEG de 1200 × 750 se abra sin sesión. Revisa la tarjeta al pegar el enlace en una app de mensajería compatible.

## Resultados históricos · 0.2.0

| Comprobación | Resultado local |
| --- | --- |
| Node.js 24.24.0 y 26.8.2 | 33 de 33 pruebas aprobadas con cada versión |
| TypeScript y Vite | Tipos correctos y compilación estática completada |
| Sonido distribuido | 20 muestras originales y 20 alternativas AAC con integridad comprobada |
| Entrega estática | HTML, CSS, JavaScript, icono y 40 grabaciones. Sin material de referencia ni nombres personales |

### Afinador y distribución

Se usaron Chromium y WebKit con perfiles táctiles de iPhone y iPad. La señal se midió antes de la salida al altavoz. En WebKit también se forzó la preferencia por AAC.

- **Interacción.** Apertura en silencio, seis notas al aire, cambio de cuerda durante el bucle, activación antes y después del primer toque, detención tras el cierre, Escape y toque exterior. También se simularon la pérdida de visibilidad y la salida de la página. Al regresar se conservaron la comparación de Am y ambas posiciones de Fa, la selección activa y el interruptor de reproducción automática.
- **Intervalos.** Los ataques programados en Web Audio al repetir la sexta y la segunda cuerda quedaron entre 2.00 y 2.03 segundos en las sesiones medidas. La latencia física del altavoz depende del dispositivo.
- **Afinación.** Se analizaron las seis muestras al aire en ambos formatos tras aplicar la tasa de reproducción observada en WebKit. Se estimó la fundamental con una ventana de Hann entre 0.1 y 1.3 segundos del ataque, a 48 kHz. El desvío absoluto fue inferior a 0.4 cents en las doce mediciones. Una cuerda pulsada varía de altura durante su decaimiento.
- **Fallos de red.** Se retrasó una carga al cambiar de nota y al cerrar el diálogo. También se simularon errores de descarga en ambos formatos. No hubo ataques tardíos ni reintentos indefinidos. Otro toque recuperó el sonido.
- **Pantallas y accesibilidad.** En cada motor se revisaron 24 anchos de 320 a 1440 píxeles con texto al 100 %, 150 % y 200 %. No se observó desbordamiento horizontal. Los controles de cuerda del afinador midieron al menos 44 píxeles de ancho al tamaño estándar. Se probaron flechas, Entrar, Espacio y Escape. axe-core 4.14.1 no detectó infracciones en inicio, guía con licencia, afinador en reposo y afinador repitiendo.
- **Orientación horizontal.** En siete tamaños de WebKit entre 568 × 320 y 1194 × 834 píxeles se comprobaron las seis cuerdas, la repetición y la detención sin desplazar el diálogo con el texto al tamaño estándar.
- **Regresión musical.** Tras cerrar el afinador se comprobaron de nuevo las catorce posiciones, sus tablaturas, los 71 ataques y la señal de salida. Pasaron los recorridos de Chromium y WebKit con Ogg y el de WebKit con AAC.
- **Paquete.** Se generó una compilación limpia en un directorio aislado y se verificaron sus 44 archivos. Solo contiene HTML, el icono, CSS, JavaScript y el audio. El enlace de GitHub apunta al repositorio del proyecto. El código y la licencia se mantienen por separado de las referencias de trabajo.

## Recorridos de la versión inicial · 0.1.0

Se usaron Chromium y WebKit automatizados con Playwright fuera de las dependencias del producto. Los perfiles móviles simulan el tamaño y la entrada táctil. La prueba de sonido midió la señal interna de Web Audio antes de la salida del dispositivo.

| Recorrido | Qué se comprobó |
| --- | --- |
| Entrada | Am, tablatura abierta y reproducción automática apagada. Se preparan solo sus cinco muestras. No se crea un contexto de reproducción hasta una interacción. |
| Catálogo completo | En cada posición se verificaron trastes, dedos, cejilla, omisiones, orden y archivo de cada ataque. Las 14 posiciones suman 71 ataques por recorrido. Se registró señal en las 14. |
| Formatos | Ogg en Chromium y WebKit. En WebKit también se forzó la preferencia por AAC para recorrer la colección alternativa. Cada recorrido reutilizó sus 20 muestras. |
| Escucha | Rasgueo, arpegio, nota aislada repetida y barrido en ambos sentidos. Se comprobó la cancelación de un arpegio y el silencio de las cuerdas omitidas. |
| Cambio de posición | Abrir Fa no dispara una selección. Elegir una variante con reproducción automática produce un único rasgueo. Se anuló un cambio pendiente mientras cargaba una nota del Fa con cejilla. |
| Conexión interrumpida | Ante el fallo de una descarga, la tablatura siguió operativa. La reproducción se recuperó al reintentar con la conexión restablecida. |
| Comparación | Selección libre, sugerencia explícita, dos Fa distintos, quitar columnas, plegar y volver a mostrar. Se recorrieron las 14 posiciones con botones y flechas. |
| Entrada táctil | Toque individual en ambos motores. En Chromium se simularon barridos rápidos y lentos en sentidos opuestos y un desplazamiento vertical sin disparar notas. |
| Adaptación | 15 anchos de 320 a 1440 píxeles CSS, tres tamaños de texto y 14 posiciones. Se revisó el desbordamiento horizontal en 630 combinaciones por motor. |
| Tableta | Perfiles de iPad Mini y iPad Pro 11 en WebKit. Primer toque en Escuchar, giro de pantalla, movimiento reducido y comparación de las dos posiciones de Fa. |
| Accesibilidad | Se inspeccionaron los nombres accesibles, el foco, las flechas, Entrar, Espacio y Escape. axe-core 4.14.1 no detectó infracciones en inicio, nota aislada, guía, selector de comparación, comparación y tablatura plegada en los dos motores. |

El análisis automatizado y el árbol de accesibilidad no sustituyen una sesión de uso con lector de pantalla. Tampoco permiten valorar la latencia física del altavoz, el tacto del instrumento en una pantalla real ni la facilidad de uso para una persona principiante.

## Primera revisión con guitarra

1. Pulsa la tercera cuerda en **Am · La menor**. Comprueba si se entiende que el 3 en el mástil es el anular y el 2 en la tablatura es el traste. Compara el La con la guitarra.
2. Activa **Comparar** y añade **C · Do mayor**. Deja el índice y el medio en su sitio y cambia solo el anular. La tercera cuerda debe pasar de La a Sol al aire.
3. Elige **F · Fa mayor**. Mantén la cejilla y levanta el dedo medio para pasar a **Fm · Fa menor**. Comprueba el cambio de La a La♭ en la tercera cuerda.
4. Prueba las cuatro formas de escucha en un teléfono o iPad. Valora la rapidez de la primera nota, el equilibrio entre cuerdas, el ritmo del arpegio y el desplazamiento vertical.
5. Abre **Afinador** y toca la sexta cuerda. Activa **Repetir cada 2 s** y compara el Mi grave con la sexta al aire de tu guitarra. Cambia a la quinta y después a la primera. Comprueba la diferencia entre ambos Mi. Pulsa **Detener** y recorre la comparación anterior.
6. Comprueba la lectura con VoiceOver u otro lector de pantalla. Registra las dudas y ajustes con notas de uso, sin recopilar datos personales.
