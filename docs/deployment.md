# Sincronización con ChatGPT Sites

GitHub conserva el código fuente de Guitar Chords. ChatGPT Sites sirve la compilación estática. La sincronización es semiautomática y va de `main` al sitio existente. Integrar un PR deja el sitio publicado sin cambios.

La publicación se inicia con una solicitud explícita como la siguiente.

> Sincronizar Guitar Chords desde main. Publicar solo si la validación es satisfactoria. Conservar la URL y el acceso público. Informar del resultado y registrar la versión.

## 1. Identificar el origen y el destino

1. Comprobar el remoto de GitHub y obtener el SHA completo de `main` después de la integración. Usar ese commit en una copia de trabajo limpia y aislada. El SHA de la rama del PR puede diferir del integrado.
2. Identificar el proyecto existente de Guitar Chords en Sites. Contrastar su URL pública con `og:url` en `index.html`. Confirmar la audiencia y la versión en producción. Distinguir la versión publicada de cualquier borrador o despliegue en curso.
3. Comparar el estado de Sites con la última publicación de la [bitácora](#bitácora-de-versiones). Si hay cambios sin registrar, comprobar su origen antes de sobrescribirlos. Si son cambios funcionales exclusivos de Sites, trasladarlos al código fuente mediante un PR y reanudar tras su integración.
4. Si el sitio coincide con el registro y desde el último SHA de GitHub publicado solo hay cambios documentales o ningún cambio, terminar sin publicar. En la primera sincronización desde GitHub, contrastar las funciones de la compilación con la versión histórica. Una coincidencia visual por sí sola no demuestra el origen de los archivos.

## 2. Validar y compilar

Usar las versiones de Node.js y pnpm declaradas en `package.json`. Desde la raíz de la copia aislada, ejecutar en orden y detenerse ante cualquier fallo.

```sh
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm test
pnpm run build
shasum -a 256 -c docs/audio.sha256
pnpm run preview --port 4173 --strictPort
```

Confirmar que `HEAD` corresponde al SHA elegido. La compilación incluye la comprobación de tipos. En sistemas sin `shasum`, usar `sha256sum -c docs/audio.sha256`.

Revisar la [compilación local](http://127.0.0.1:4173/) según la [guía de validación](validation.md). Comprobar acordes y tablatura, práctica en bucle, afinador, controles táctiles en horizontal y metadatos para compartir. Detener el servidor de prueba al terminar.

## 3. Publicar y verificar

1. Volver a comprobar que el SHA de `main` y el estado del sitio siguen siendo los revisados. Si cambiaron, reconciliar las diferencias y repetir las comprobaciones afectadas.
2. Comparar la lista de rutas y las sumas SHA-256 de los archivos de `dist/` con la distribución de la versión publicada. Si coinciden, registrar la equivalencia en el paso 5 sin crear otra versión.
3. Si hay diferencias previstas, sustituir la distribución estática completa por el contenido validado de `dist/`. Conservar las rutas de `index.html`, `mark.svg` y `assets/`. Excluir archivos obsoletos, código de desarrollo, documentación y secretos. Guardar y desplegar la nueva versión en el mismo proyecto, preservando su configuración, URL y audiencia pública.
4. Esperar el estado final del despliegue y comprobar que la versión solicitada está activa. Confirmar la URL, la audiencia y la carga sin sesión de la página y sus recursos principales. Si alguna comprobación queda pendiente, indicarla en el informe.
5. Informar del SHA de GitHub, versión y SHA de Sites, resultado, URL y audiencia. Registrar la publicación o equivalencia confirmada en la bitácora mediante un PR documental independiente. Si falla la escritura de la bitácora, completar el registro con la evidencia ya obtenida sin desplegar de nuevo.

## Fallos y reversión

- **Antes de publicar**, conservar la versión activa si falla una prueba o hay dudas sobre el destino.
- **Ante una interrupción**, consultar el estado del mismo despliegue antes de reintentar. Si sigue pendiente, esperar su resolución. Diferenciar un fallo de publicación de una verificación posterior incompleta.
- **Ante una regresión**, proponer la última versión estable verificada. Con autorización para revertir, volver a publicarla en el mismo sitio, verificarla y añadir una entrada de reversión. Corregir o revertir el código en GitHub mediante un PR antes de la siguiente sincronización.

## Bitácora de versiones

Cada fila representa un evento confirmado. Las horas se expresan en UTC y los SHA se abrevian a 12 caracteres cuando son inequívocos. El SHA de GitHub identifica el código compilado y el de Sites identifica la revisión alojada. El signo «—» indica que no se ha verificado la correspondencia con GitHub.

| Fecha y hora UTC | Versión de Sites | SHA de GitHub | SHA de Sites | Resultado | Alcance |
| --- | --- | --- | --- | --- | --- |
| 2026-12-24 00:07 | 1 | — | `bccb954bd1d9` | Publicada | Distribución estática inicial |
| 2026-12-24 00:25 | 2 | — | `e2e5f408aa5d` | Publicada | Vista previa de enlaces y ajuste del área táctil de las cuerdas |
| 2026-12-24 22:23 | 3 | — | `86aed958fc06` | Publicada | Catálogo de 21 acordes, práctica en bucle y metrónomo |
| 2026-12-24 22:25 | 4 | — | `912baeaef414` | Publicada | Escritura de las terceras menores y séptimas con bemoles según el acorde |

Añadir una fila por publicación, reversión o equivalencia verificada. En una equivalencia, conservar el número de versión existente y usar la fecha de la comprobación. Para el SHA de GitHub usar siempre la revisión compilada, nunca el commit posterior que actualiza esta tabla. Conservar las filas anteriores.
