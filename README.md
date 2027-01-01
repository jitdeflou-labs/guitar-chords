# Guitar Chords

Diccionario visual de acordes para guitarra clásica y editor de progresiones con tablatura, comparación de posiciones, metrónomo, batería táctil, secuenciador y afinador de oído. Funciona en el navegador, sin registro ni acceso al micrófono.

Abre en **Am · La menor**, en silencio y con la tablatura visible. En **Explorar**, elige una de las doce raíces y luego su acorde mayor, menor o de séptima dominante. El catálogo reúne 36 posiciones. Los botones **♭** y **♯** cambian el cifrado y la escritura de las notas. La digitación y la altura se conservan.

## Para crear

En **Crear** (`#crear`), el mismo cifrado sirve para escribir y seguir la reproducción. Al tocar un acorde se selecciona en su línea. En este ejemplo se puede cambiar Am por A7 y pulsar **Escuchar** para oír la llegada a Dm.

```text
C | Am |
Dm G7 | C |
```

- Cada línea forma un sistema. Los espacios separan los acordes y `|` cierra cada compás, incluido el último de cada sistema. Se admiten hasta 64 compases de uno a cuatro acordes y grafías como `Db`, `D♭`, `C#` y `C♯`.
- **Limpiar** detiene el audio y deja el primer sistema en blanco. **Deshacer** restaura la progresión hasta que se edite el cifrado o se añada una línea. Se conservan el título, el autor y el tempo.
- **+ Sistema** o Enter añaden una línea. También se pueden pegar varias a la vez. Retroceso elimina una línea vacía si queda otra.
- Si el cifrado está incompleto, **Escuchar** indica el sistema y el compás. **Corregir** lleva al texto y **Añadir barra** completa el cierre que falte. Las descargas se habilitan al corregir el cifrado.
- **Rasgueo** reparte el compás por igual. **Arpegio** toca dos corcheas por pulso. Con tres acordes reparte los pulsos en 1 + 1 + 2. En el ejemplo, Dm y G7 duran dos pulsos cada uno en ambos modos.
- El tempo admite de 40 a 180 BPM. El **Metrónomo** empieza activado, acentúa el primer pulso y se puede silenciar durante la reproducción. Las flechas de **Repetir** junto a la doble barra final activan el bucle. Al desactivarlo, termina la vuelta actual.
- El PDF conserva los saltos de sistema, los diagramas y el signo de repetición si está activo. El WAV y el MIDI incluyen una vuelta sin metrónomo. El título y el autor son opcionales. Los archivos se generan en el dispositivo. El texto se conserva al cambiar de sección y se pierde al recargar o cerrar la página.

### Laboratorio de rasgueos

En **Crear**, elige **Patrón** o abre **Laboratorio de rasgueos** en el secuenciador. La fila de guitarra y las siete piezas de la batería comparten tempo, cursor y duración del patrón. La secuencia de 1, 2 o 4 compases se repite desde el principio del cifrado y termina con él. Cada rasgueo utiliza el acorde vigente en ese instante. Con tres acordes, el reparto sigue siendo de tres partes iguales.

1. Prueba `Am | Dm | C | G |` a 72 BPM. Elige **A pulso** para practicar las bajadas. En **Contratiempo**, pasa sin tocar en el pulso 3 y vuelve a entrar al subir en el «y». **Solo en los «y»** trabaja las subidas.
2. Toca una casilla para cambiar entre ↓ (abajo), ↑ (arriba), × (apagar las cuerdas) y borde punteado (pasar sin tocar). Al pasar, el acorde sigue sonando hasta el próximo ataque, corte o cambio de acorde. El selector de ejercicios y **Vaciar compás** afectan solo a la guitarra del compás visible.
3. Añade bombo en 1 y 3 y caja en 2 y 4. Pulsa **Escuchar** y edita las dos pistas durante la reproducción. Puedes pasar de corcheas a semicorcheas. Si hay notas o cortes intermedios, la vista se mantiene en 1/16 para que sigan visibles.
4. Desactiva **Guitarra** para seguir las flechas con el instrumento. **Batería** comparte su estado con **Acompañar cifrado**. Con ambas pistas silenciadas se puede practicar con el clic. El WAV y el MIDI incluyen solo las pistas activas y requieren al menos un ataque en la vuelta. El PDF conserva el cifrado.

Cambiar a **Rasgueo** o **Arpegio** conserva el patrón en memoria. **Grabar** y **Bucle** siguen actuando sobre la batería. Al cerrar o recargar se pierden las ediciones.

### Para grabar un ritmo

En **Crear**, debajo del tempo, la **Batería** se puede tocar con varios dedos a la vez, incluso sin escribir acordes.

1. Elige 1, 2 o 4 compases. Deja **Por capas** activo y pulsa **Grabar**. Espera cuatro clics al tempo elegido. La precuenta se oye una sola vez, incluso con el metrónomo silenciado.
2. Cuando aparezca **Grabando**, toca el bombo (Kick) en los pulsos 1 y 3. En la siguiente vuelta, añade la caja (Snare) en 2 y 4. Cada vuelta conserva las anteriores y ajusta los golpes a la semicorchea más cercana.
3. Pulsa **Detener** para terminar. **Bucle** reproduce solo la batería. Puedes volver a pulsar **Grabar** para sumar otra capa. Para sustituir el ritmo, elige **Una vuelta**. Una toma vacía conserva el ritmo anterior.

### Para componer por pasos

El **Secuenciador** muestra las siete piezas y sus números MIDI. Cada compás de 4/4 tiene 16 pasos, cuatro por pulso. Toca una casilla para añadir o quitar un golpe. Puedes empezar con la cuadrícula vacía o corregir una grabación mientras suena. Con el teclado, usa las flechas para moverte y Espacio o Entrar para editar.

En ritmos de varios compases, elige el número del compás que quieras editar. Activa **Seguir** para volver a ver el que está sonando. Acortar el bucle conserva los compases ocultos al ampliarlo de nuevo.

Con **Acompañar cifrado** activo, **Escuchar**, WAV y MIDI incluyen el ritmo junto a la guitarra. La precuenta y el clic quedan fuera de los archivos. **Borrar** retira todo el ritmo y permite deshacer. Se conserva al cambiar de sección y se pierde al cerrar o recargar la página.

## Para practicar

- Mira la guitarra de frente, con la sexta cuerda a la izquierda. La barra amarilla indica qué cuerdas abarca la cejilla. Los círculos numerados indican los dedos, ○ indica una cuerda al aire y × señala una cuerda que se omite.
- Pulsa **Escuchar** para oír el rasgueo o **Arpegio** para recorrer las notas. Activa **Sonar al cambiar** si quieres oír cada posición al seleccionarla.
- Toca una cuerda en la caja de madera o desliza el dedo en horizontal. El mástil y la tablatura señalan la misma cuerda.
- En la tablatura, la primera cuerda va arriba. Los números indican trastes. El 0 representa una cuerda al aire y la línea sin número indica que se omite.
- **Comparar** empieza con la posición actual. Añade acordes desde el selector, con **Añadir acorde** o con una sugerencia. Pulsa un encabezado para cambiar de posición y la × inferior para retirar una columna. Plegar conserva el grupo. Salir de la comparación deja solo la posición activa.
- En **Comparar**, pulsa **Practicar**. El bucle empieza en la primera columna y dedica un compás de 4/4 a cada acorde. Rasguea en el primer pulso y prepara el siguiente acorde en el cuarto. **Detener** conserva el grupo.
- El metrónomo arranca a 72 pulsos por minuto (BPM). Ajusta la velocidad entre 40 y 180 BPM con la barra o los botones − y +. Pulsa **Clic** para silenciar el metrónomo y seguir la cuenta en pantalla.
- En **Afinador**, toca una cuerda y compara su sonido con el de tu guitarra al aire. La sexta es el Mi grave y la primera, el Mi agudo. **Repetir cada 2 s** deja las manos libres. Al cambiar de cuerda también cambia la referencia. Pulsa **Detener** para silenciarla.
- Con teclado, usa Tab, Entrar y Espacio. Las flechas izquierda y derecha recorren las cuerdas y las columnas. Escape cierra los diálogos.

## Desarrollo local

Usa Node.js 24 o posterior y pnpm 12.4.1, la versión fijada en `package.json`. Desde el directorio `guitar-chords`, ejecuta los siguientes comandos.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Para comprobar la versión estática, detén el servidor de desarrollo si lo deseas y ejecuta las pruebas y la compilación.

```sh
pnpm test
pnpm run build
pnpm run preview --port 4173 --strictPort
```

La [vista previa local](http://127.0.0.1:4173/) sirve `dist/` por HTTP. El comando de compilación comprueba los tipos antes de generar los archivos. También se puede ejecutar `pnpm run typecheck` por separado. La aplicación carga los recursos con rutas relativas para que puedas servirla desde un subdirectorio.

## Arquitectura

El sitio usa TypeScript, HTML, CSS, SVG y Web Audio. Vite compila los archivos y el navegador se encarga de la interacción. El código de la aplicación carece de dependencias de ejecución. El sitio funciona sin registro, cookies, analítica, micrófono ni servicios de audio externos. La selección dura lo que dura la página.

| Ubicación | Responsabilidad |
| --- | --- |
| `src/data/chords/` | Catálogo, digitaciones y cambios de acorde sugeridos |
| `src/lib/music/` | Afinación, notas, orden de cuerdas y secuencias |
| `src/lib/music/song.ts` | Lectura del cifrado y cambio de enarmonía |
| `src/lib/chart.ts` y `src/lib/chart/` | PDF de compases y diagramas |
| `src/lib/practice.ts` | Nota explorada, posición confirmada y comparación |
| `src/lib/audio/` | Muestras, reproducción y exportación a WAV y MIDI |
| `src/components/` | Editor, batería, secuenciador, selector, guitarra, afinador, gestos, tablatura, práctica y explicación del acorde |
| `src/styles/` | Estilos adaptables, veta de cedro y roseta |
| `src/main.ts` | Coordinación de la interfaz, el estado y el sonido |
| `public/assets/audio/nylon/` | Grabaciones locales de guitarra clásica |
| `public/assets/audio/click.wav` | Clic del metrónomo |
| `public/assets/guitar-chords-preview.jpg` | Imagen para compartir el enlace |
| `tests/` | Pruebas con el ejecutor integrado de Node.js |

La fuente de cada posición es una lista de seis entradas, de la sexta cuerda a la primera. `null` significa omitir, `0` indica al aire y `[traste, dedo]` indica una cuerda pisada. La cejilla se dibuja una vez sobre el mástil. Los trastes efectivos por cuerda determinan el sonido y la tablatura.

## Documentación

- [Catálogo y desarrollo de la experiencia](docs/experience.md)
- [Fuente, preparación e inventario del sonido](docs/audio.md)
- [Validación técnica y pruebas con una guitarra](docs/validation.md)
- [Sincronización del sitio oficial y bitácora de versiones](docs/deployment.md)

## Distribución y licencia

Para servir la aplicación, publica el contenido de una compilación limpia de `dist/` en un alojamiento estático. Conserva la estructura relativa de `assets/` y el icono junto a `index.html`. La carpeta de desarrollo y los materiales de referencia quedan fuera de la distribución.

La vista previa del enlace usa los metadatos Open Graph y Twitter Card de `index.html`. Si cambia la dirección pública, actualiza las URL absolutas de `og:url`, `og:image` y `twitter:image`. Comprueba que la página y la imagen sean accesibles sin iniciar sesión.

El [código del proyecto](https://github.com/jitdeflou-labs/guitar-chords) se distribuye bajo la [licencia MIT](LICENSE). Las grabaciones de guitarra y sus copias en AAC se ofrecen bajo [CC0 1.0](docs/audio.md). El campo `private` de `package.json` previene una publicación accidental en el registro de paquetes.
