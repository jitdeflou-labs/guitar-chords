# Guitar Chords

Diccionario visual de acordes para guitarra clásica con tablatura, comparación de posiciones y afinador de oído. Funciona en el navegador, sin registro ni acceso al micrófono.

Incluye 13 acordes en 14 posiciones. Abre en **Am · La menor**, en silencio y con la tablatura visible. Selecciona una nota y luego un acorde. **C · Do mayor** tiene una sola posición y se elige directamente. **F · Fa mayor** permite elegir entre tres cuerdas y cejilla completa.

## Para practicar

- Mira la guitarra de frente, con la sexta cuerda a la izquierda. Los círculos numerados indican los dedos, ○ indica una cuerda al aire y × señala una cuerda que se omite.
- Pulsa **Escuchar** para oír el rasgueo o **Arpegio** para recorrer las notas. Activa **Sonar al cambiar** si quieres oír cada posición al seleccionarla.
- Toca una cuerda en la caja de madera o desliza el dedo en horizontal. El mástil y la tablatura señalan la misma cuerda.
- En la tablatura, la primera cuerda va arriba. Los números indican trastes. El 0 representa una cuerda al aire y la línea sin número indica que se omite.
- **Comparar** empieza con la posición actual. Añade acordes desde el selector, con **Añadir acorde** o con una sugerencia. Pulsa un encabezado para cambiar de posición y la × inferior para retirar una columna. Plegar conserva el grupo. Salir de la comparación deja solo la posición activa.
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

La [vista previa local](http://127.0.0.1:4173/) sirve `dist/` por HTTP. El comando de compilación comprueba los tipos antes de generar los archivos. También se puede ejecutar `pnpm run typecheck` por separado. Las rutas de producción son relativas para poder servir la carpeta desde un subdirectorio.

## Arquitectura

El sitio usa TypeScript, HTML, CSS, SVG y Web Audio. Vite compila los archivos y el navegador se encarga de la interacción. El código de la aplicación carece de dependencias de ejecución. El sitio funciona sin registro, cookies, analítica, micrófono ni servicios de audio externos. La selección dura lo que dura la página.

| Ubicación | Responsabilidad |
| --- | --- |
| `src/data/chords/` | Catálogo, digitaciones y cambios de acorde sugeridos |
| `src/lib/music/` | Afinación, notas, orden de cuerdas y secuencias |
| `src/lib/practice.ts` | Nota explorada, posición confirmada y comparación |
| `src/lib/audio/` | Carga y afinación de muestras, reproducción, repetición y cancelación |
| `src/components/` | Selector, guitarra, afinador, gestos, tablatura y explicación del acorde |
| `src/styles/` | Estilos adaptables, veta de cedro y roseta |
| `src/main.ts` | Coordinación de la interfaz, el estado y el sonido |
| `public/assets/audio/nylon/` | Grabaciones locales de guitarra clásica |
| `tests/` | Pruebas con el ejecutor integrado de Node.js |

La fuente de cada posición es una lista de seis entradas, de la sexta cuerda a la primera. `null` significa omitir, `0` indica al aire y `[traste, dedo]` indica una cuerda pisada. La cejilla se dibuja una vez sobre el mástil. Los trastes efectivos por cuerda determinan el sonido y la tablatura.

## Documentación

- [Catálogo y desarrollo de la experiencia](docs/experience.md)
- [Fuente, preparación e inventario del sonido](docs/audio.md)
- [Validación técnica y pruebas con una guitarra](docs/validation.md)

## Distribución y licencia

Para servir la aplicación, publica el contenido de una compilación limpia de `dist/` en un alojamiento estático. Conserva la estructura relativa de `assets/` y el icono junto a `index.html`. La carpeta de desarrollo y los materiales de referencia quedan fuera de la distribución.

El [código del proyecto](https://github.com/jitdeflou-labs/guitar-chords) se distribuye bajo la [licencia MIT](LICENSE). Las grabaciones de guitarra y sus copias en AAC se ofrecen bajo [CC0 1.0](docs/audio.md). El campo `private` de `package.json` previene una publicación accidental en el registro de paquetes.
