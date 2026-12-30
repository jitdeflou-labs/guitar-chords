# Sonido de guitarra clásica

Las grabaciones proceden de [Meta Nylon Guitar](https://github.com/facebookincubator/Meta-open-sound/blob/a35af6ccc89efbb119778d41d12db03ecafb3889/systems/instruments/meta-nylon-guitar/README.md), dentro de [Meta Open Sound](https://github.com/facebookincubator/Meta-open-sound/blob/a35af6ccc89efbb119778d41d12db03ecafb3889/README.md). El [inventario del instrumento](https://github.com/facebookincubator/Meta-open-sound/blob/a35af6ccc89efbb119778d41d12db03ecafb3889/systems/instruments/meta-nylon-guitar/manifest.json) identifica la colección como `CC0-1.0`. Se puede consultar la [dedicación CC0 1.0](https://github.com/facebookincubator/Meta-open-sound/blob/a35af6ccc89efbb119778d41d12db03ecafb3889/LICENSE).

Se usó la revisión `a35af6ccc89efbb119778d41d12db03ecafb3889` y la capa de pulsación con los dedos `Vel01Finger`. El banco contiene veinte combinaciones de cuerda y traste. Dos cuerdas que dan la misma altura pueden tener timbres diferentes. Cada archivo identifica la cuerda y el traste de origen.

## Archivos

Las claves `sN-fM` indican la cuerda N y el traste M. El navegador da preferencia a Ogg Vorbis cuando declara soporte. Si el formato falla, intenta la alternativa. Las dos colecciones se sirven desde `public/assets/audio/nylon/`.

| Conjunto | Tamaño | Preparación |
| --- | ---: | --- |
| Ogg Vorbis | 1 146 588 bytes | Originales de Meta con nombres locales |
| AAC en M4A | 1 075 446 bytes | Copias para navegadores que necesitan otro formato |

La primera posición, Am, prepara cinco grabaciones que suman 297 520 bytes en Ogg. El resto se solicita a medida que cambia la posición. Las grabaciones ya decodificadas se reutilizan en la página. Las solicitudes fallidas se retiran de la caché para permitir otro intento. El catálogo y los diagramas siguen disponibles si el audio falla.

## Tratamiento y reproducción

- Para preparar las copias M4A se decodificó el Ogg a PCM mono de 48 kHz y se guardó temporalmente en WAV de 16 bits. La conversión se realizó con `afconvert -f m4af -d aac -b 80000 entrada.wav salida.m4a` en macOS.
- Se midió la fundamental de cada nota con una ventana de Hann sobre la región sostenida y una transformada de Fourier cerca de su frecuencia esperada. La referencia es A4 a 440 Hz. `src/lib/audio/samples.ts` conserva los pequeños desvíos observados en cents. Se corrigen con la tasa de reproducción de cada voz, conservando el archivo original.
- De las 43 combinaciones del catálogo, 23 carecen de una grabación propia. Se usa la toma más cercana de la misma cuerda y se multiplica su tasa corregida por `2 ** ((trasteDestino - trasteGrabado) / 12)`. El ajuste se aplica a cada voz para que la muestra en caché conserve su afinación de origen.
- Al decodificar se detecta el ataque y se conservan hasta 2 ms previos. El ajuste de nivel toma los primeros 300 ms de la nota y limita la ganancia según su pico. En Explorar, un compresor en la salida conjunta controla los transitorios.
- El rasgueo programado separa los ataques 7 ms. En un acorde de seis cuerdas transcurren 35 ms entre el primer ataque y el último. En Explorar, el arpegio los separa 460 ms. Para el gesto manual se tienen en cuenta los tiempos y la dirección del puntero, interpolando las cuerdas que haya cruzado entre eventos.
- El contexto de reproducción se crea por interacción. Un cambio de posición invalida las cargas anteriores, cancela los indicadores pendientes y desvanece las voces activas. La salida queda en silencio al ocultar la página.

## Progresiones

Crear comparte el banco de guitarra y el contexto de audio de Explorar. La reproducción, el WAV y el MIDI usan los mismos tiempos de ataque y apagado. Cada cuerda suena hasta que se vuelve a pulsar o cambia el acorde.

- **Rasgueo** reparte el compás por igual entre los acordes y separa los ataques de las cuerdas por 7 ms.
- **Arpegio** mantiene dos corcheas por pulso con cualquier digitación. Cada acorde comienza en su bajo. Si dura un pulso, sigue la tercera o la séptima dominante. Si dura dos, el arpegio asciende por tres cuerdas. Si ocupa el compás, vuelve al registro grave en el tercer pulso y desciende por las voces agudas. Con tres acordes, los cambios caen en los pulsos 1, 2 y 3 y el último acorde se mantiene hasta el final del compás.

- **WAV.** Se renderiza una vuelta de audio mono PCM de 16 bits a 48 kHz. El procesamiento por bloques limita la memoria temporal. El corte se hace entre acordes y se redondean los tiempos acumulados para mantener la duración total.
- **MIDI.** Un archivo de formato 0 incluye una pista, compás de 4/4, tempo, programa de guitarra de nailon y eventos de inicio y fin de cada nota a 960 pulsos por negra. El instrumento del reproductor determina el timbre.

## Batería en Crear

Las siete piezas se sintetizan una vez en el navegador a 32 kHz. El bombo, la caja y los dos toms combinan una caída de tono con resonancias y ruido de ataque. El hi-hat cerrado y los dos platos crash usan ruido filtrado con distintas resonancias y duraciones. Los mismos sonidos se usan al tocar, repetir y exportar a WAV. El inventario de grabaciones se conserva intacto.

El reloj de Web Audio fija el inicio tras cuatro negras al tempo de Crear. La precuenta usa el clic compartido o, si tarda en cargar o falla, un pulso sintético. Las piezas se oyen al tocarlas. Los golpes anteriores al inicio quedan fuera de la grabación.

El secuenciador y la grabación comparten un patrón en memoria. Cada compás de 4/4 tiene 16 pasos. Dos golpes de una pieza en el mismo paso se fusionan. Las piezas diferentes se superponen. Al grabar por capas se redondea el tiempo transcurrido desde el inicio a la semicorchea más cercana y se toma el resto de dividir por la longitud del patrón. Así, un golpe adelantado al final de una vuelta puede caer en el primer paso de la siguiente. El golpe escuchado al tocar se omite en esa misma aparición y se reproduce en las vueltas posteriores.

En **Por capas**, las vueltas comparten un solo origen temporal y una sola precuenta. **Una vuelta** usa un patrón provisional hasta confirmar una toma con golpes. Tanto el bucle como el acompañamiento programan hasta 100 ms de audio por adelantado. Una edición modifica las fuentes pendientes de esa pieza y ese paso sin interrumpir las demás. Si el ataque ya ocurrió, el cambio se escucha en la siguiente repetición.

Con el acompañamiento activo, la batería comparte el origen temporal de los acordes. El patrón vuelve a empezar con cada vuelta del cifrado y termina con él. El WAV conserva las colas de los platos entre bloques. El MIDI reserva el canal 10 para la percusión General MIDI y el canal 1 para la guitarra. Cada paso equivale a 240 pulsos MIDI. Los números de nota visibles en el secuenciador proceden de la misma tabla que la exportación. Los archivos omiten el clic y la precuenta.

## Práctica y metrónomo

La práctica prepara las muestras de las columnas seleccionadas. El reloj de Web Audio marca los cuatro pulsos del compás y el rasgueo del primero. Al cambiar de acorde se amortiguan también las cuerdas que quedan en silencio en la nueva posición.

El metrónomo usa un solo golpe generado con Sound, recortado y ajustado de nivel. Se guarda en `public/assets/audio/click.wav` como PCM mono de 16 bits a 24 kHz. Es un recurso independiente del banco de guitarra de Meta. El primer pulso tiene un clic más fuerte. Si el archivo falla, se mantienen la guitarra y la cuenta visual.

## Afinación por comparación

El afinador usa las seis tomas `sN-f0` del mismo instrumento. `openString` y `openFrequency` comparten la afinación del mástil. La frecuencia se calcula en temperamento igual respecto a La4 = 440 Hz. Cada repetición reproduce la toma desde su ataque, con el ajuste de afinación y de nivel de los acordes. La voz anterior se desvanece para evitar chasquidos.

El intervalo de dos segundos comienza cuando el reproductor indica el ataque de la muestra. Solo se programa una repetición a la vez. Una descarga lenta retrasa el primer sonido sin acumular ataques. El control **Detener** invalida las cargas pendientes. Ante un error de ambos formatos se desactiva el bucle y se permite volver a tocar la cuerda.

## Correspondencia de archivos

La columna de origen se refiere a la [carpeta Ogg fijada para esta versión](https://github.com/facebookincubator/Meta-open-sound/tree/a35af6ccc89efbb119778d41d12db03ecafb3889/systems/instruments/meta-nylon-guitar/ogg). El manifiesto enumera los nombres con extensión WAV. El sufijo `s` de una altura en ese catálogo significa sostenido.

| Clave | Nota | Original |
| --- | --- | --- |
| `s6-f0` | E2 | `INSGuitarNylon_StringLowE_Vel01Finger_E2_01.ogg` |
| `s6-f1` | F2 | `INSGuitarNylon_StringLowE_Vel01Finger_F2_01.ogg` |
| `s6-f3` | G2 | `INSGuitarNylon_StringLowE_Vel01Finger_G2_01.ogg` |
| `s5-f0` | A2 | `INSGuitarNylon_StringA_Vel01Finger_A2_01.ogg` |
| `s5-f2` | B2 | `INSGuitarNylon_StringA_Vel01Finger_B2_01.ogg` |
| `s5-f3` | C3 | `INSGuitarNylon_StringA_Vel01Finger_C3_01.ogg` |
| `s4-f0` | D3 | `INSGuitarNylon_StringD_Vel01Finger_D3_01.ogg` |
| `s4-f2` | E3 | `INSGuitarNylon_StringD_Vel01Finger_E3_01.ogg` |
| `s4-f3` | F3 | `INSGuitarNylon_StringD_Vel01Finger_F3_01.ogg` |
| `s3-f0` | G3 | `INSGuitarNylon_StringG_Vel01Finger_G3_01.ogg` |
| `s3-f1` | G♯3 | `INSGuitarNylon_StringG_Vel01Finger_Gs3_01.ogg` |
| `s3-f2` | A3 | `INSGuitarNylon_StringG_Vel01Finger_A3_01.ogg` |
| `s2-f0` | B3 | `INSGuitarNylon_StringB_Vel01Finger_B3_01.ogg` |
| `s2-f1` | C4 | `INSGuitarNylon_StringB_Vel01Finger_C4_01.ogg` |
| `s2-f2` | C♯4 | `INSGuitarNylon_StringB_Vel01Finger_Cs4_01.ogg` |
| `s2-f3` | D4 | `INSGuitarNylon_StringB_Vel01Finger_D4_01.ogg` |
| `s1-f0` | E4 | `INSGuitarNylon_StringHighE_Vel01Finger_E4_01.ogg` |
| `s1-f1` | F4 | `INSGuitarNylon_StringHighE_Vel01Finger_F4_01.ogg` |
| `s1-f2` | F♯4 | `INSGuitarNylon_StringHighE_Vel01Finger_Fs4_01.ogg` |
| `s1-f3` | G4 | `INSGuitarNylon_StringHighE_Vel01Finger_G4_01.ogg` |

Para comprobar el contenido desde la raíz del proyecto, usa `shasum -a 256 -c docs/audio.sha256`. Al modificar la colección hay que revisar la tabla, las desviaciones de afinación, ambas codificaciones y las pruebas de cobertura.
