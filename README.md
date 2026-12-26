# Guitar Chords

Diccionario visual de acordes para guitarra clásica y editor de progresiones con tablatura, comparación de posiciones, metrónomo y afinador de oído. Funciona en el navegador, sin registro ni acceso al micrófono.

Abre en **Am · La menor**, en silencio y con la tablatura visible. En **Explorar**, elige una de las doce raíces y luego su acorde mayor, menor o de séptima dominante. El catálogo reúne 36 posiciones. Los botones **♭** y **♯** cambian el cifrado y la escritura de las notas. La digitación y la altura se conservan.

## Para crear

En **Crear** (`#crear`), escribe un cifrado y pulsa **Escuchar**. Para probar un cambio, sustituye Am por A7 en el segundo compás y escucha la llegada a Dm.

```text
C | Am | Dm G7 | C |
```

- Una barra vertical o un salto de línea separa compases de 4/4. Los espacios reparten cada compás entre uno y cuatro acordes. En el ejemplo, Dm y G7 duran dos pulsos cada uno. El límite es de 64 compases.
- Se admiten `Db`, `D♭`, `C#` y `C♯`, entre otras grafías del catálogo. El selector de enarmonía reescribe el cifrado. Los botones del editor insertan los signos en el cursor.
- Elige **Rasgueo** o **Arpegio** y entre 40 y 180 BPM. El **Metrónomo** empieza activado y acentúa el primer pulso de cada compás. Puedes silenciarlo y reactivarlo sin interrumpir la guitarra. Cambiar los acordes, la interpretación o el tempo detiene la reproducción.
- En **Compases**, pulsa las flechas de **Repetir** junto a la doble barra final. Aparecerán los dos puntos de repetición y la progresión volverá al inicio al terminar cada vuelta. Pulsa otra vez para terminar al final de la vuelta actual.
- Escribe un título y autor opcionales. El PDF incluye los diagramas y muestra la barra de repetición si está activada. El WAV y el MIDI contienen una vuelta sin metrónomo. El navegador genera los archivos en el dispositivo. El texto se conserva al alternar secciones y se pierde al recargar o cerrar la página.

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
| `src/components/` | Editor, selector, guitarra, afinador, gestos, tablatura, práctica en bucle y explicación del acorde |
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
