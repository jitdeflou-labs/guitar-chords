# Sincronización con ChatGPT Sites

GitHub conserva el código fuente de Guitar Chords. ChatGPT Sites sirve la compilación estática. La sincronización es semiautomática y va de `main` al sitio existente. Integrar un PR deja el sitio publicado sin cambios.

La publicación se inicia con una solicitud explícita como la siguiente.

> Sincronizar Guitar Chords desde main. Publicar solo si la validación es satisfactoria. Conservar la URL y el acceso público. Informar del resultado y registrar la versión.

## 1. Identificar el origen y el destino

1. Comprobar el remoto de GitHub y obtener el SHA completo de `main` después de la integración. Usar ese commit en una copia de trabajo limpia y aislada. El SHA de la rama del PR puede diferir del integrado.
2. Confirmar el proyecto existente en Sites, su URL frente a `og:url` en `index.html` y su audiencia pública. Consultar por separado la versión y el SHA completo de la revisión activa y de la última guardada. Identificar los despliegues en curso y esperar su resolución. Ante un borrador distinto, preservar su contenido y aclarar las diferencias antes de continuar.
3. Buscar el **último evento confirmado** de la [bitácora](#bitácora-de-versiones) que corresponda al proyecto, versión y SHA activos. Considerar publicaciones, equivalencias y reversiones. Si hay cambios sin registrar o falta evidencia, detenerse y reconciliar el historial. Trasladar los cambios exclusivos de Sites a GitHub mediante un PR. Tras una reversión, bloquear la sincronización hasta integrar la corrección o reversión del código en `main`.
4. Si la revisión activa sigue intacta y tiene un SHA de GitHub verificado, comparar ese SHA con `main`. Si no hay cambios o solo cambió documentación sin efecto en la distribución, terminar sin publicar ni añadir una fila. Con «—» en GitHub, aplicar la primera sincronización aunque el último commit sea documental. Contrastar la funcionalidad con la versión histórica activa y comprobar por separado la identidad de archivos.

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

## 3. Comparar las distribuciones

Obtener una exportación completa de los archivos originales de la revisión activa o recuperar su inventario íntegro archivado con el proyecto, la versión y el SHA completo de Sites. Si no se puede acreditar esa correspondencia, detener la publicación. La navegación anónima sirve para probar el acceso. Puede omitir archivos sin enlaces y devolver HTML transformado por el alojamiento.

El [generador de inventarios](../scripts/distribution-manifest.mjs) imprime las rutas relativas ordenadas con su SHA-256. Asignar a `EVIDENCE` la ruta de un directorio nuevo y privado fuera del repositorio y de ambas distribuciones. Para una exportación, indicar su raíz en `ACTIVE_DIR`. Si se recupera un inventario verificado en el mismo formato, copiarlo a `$EVIDENCE/active.sha256` y omitir las dos líneas que usan `ACTIVE_DIR`.

```sh
(
  set -C
  test -d "${EVIDENCE:-}" || exit 2
  test -d "${ACTIVE_DIR:-}" || exit 2
  node scripts/distribution-manifest.mjs dist > "$EVIDENCE/candidate.sha256" || exit 2
  node scripts/distribution-manifest.mjs "$ACTIVE_DIR" > "$EVIDENCE/active.sha256" || exit 2
  test -s "$EVIDENCE/active.sha256" || exit 2
  diff -u "$EVIDENCE/active.sha256" "$EVIDENCE/candidate.sha256"
)
```

El bloque protege los inventarios existentes contra sobrescritura. Solo interpretar el resultado si ambos inventarios están completos. El código 0 de `diff` indica identidad, el 1 indica diferencias y cualquier otro resultado exige detenerse e investigar el error. Revisar archivos modificados, ausentes y sobrantes. Confirmar `index.html`, `mark.svg` y los recursos de `assets/`. Excluir desarrollo, documentación, secretos y archivos obsoletos.

## 4. Decidir, verificar y registrar

1. Antes de guardar o confirmar una equivalencia, volver a comprobar el SHA de `main`, el destino, las revisiones activa y guardada y las operaciones pendientes. Si algo cambió o una diferencia carece de explicación, detenerse, reconciliar y repetir las comprobaciones afectadas.
2. **Archivos idénticos.** Conservar la versión de Sites. Si la correspondencia con el SHA de GitHub ya está registrada, terminar. En otro caso, verificar la carga sin sesión y pasar directamente al punto 5 para registrar una sola equivalencia sin guardar ni desplegar.
3. **Diferencias previstas.** Solo con solicitud explícita, validación satisfactoria y una vía comprobada para recuperar la versión activa, sustituir la distribución completa por el contenido validado de `dist/` en el mismo proyecto. Preservar configuración, URL y audiencia pública. Antes de desplegar, cotejar la revisión guardada con el inventario candidato y confirmar que el origen y la versión activa siguen intactos. Si falta evidencia o hay otra operación en curso, detenerse. Anotar el identificador del despliegue al iniciarlo.
4. Esperar el estado final. Si tuvo éxito, confirmar que la versión y el SHA activos son los de la revisión desplegada. Verificar la URL, la audiencia y la carga sin sesión de la página y sus recursos principales. Si falta una comprobación, informar qué queda pendiente y conservar la evidencia sin dar el evento por confirmado.
5. Conservar fuera del repositorio y del sitio el inventario, los archivos recuperables o su referencia verificable, el SHA completo de GitHub usado para compilar, el proyecto, la versión y el SHA completo de Sites. Para cada despliegue, incluir su identificador, estado final y hora UTC. No incluir credenciales. Informar de ambas revisiones, resultado, URL y audiencia. Proponer la fila confirmada en un PR documental independiente.

## Fallos y reversión

- **Antes de publicar**, conservar la versión activa si falla una prueba o hay dudas sobre el destino.
- **Ante una interrupción**, consultar el mismo despliegue por su identificador. Si se desconoce, reconstruirlo antes de reintentar. Si sigue pendiente, esperar. Si falló, comprobar qué sigue activo y resolver la causa. Si tuvo éxito, completar la verificación pendiente. Si solo falló la bitácora, reconstruir la fila con la evidencia conservada sin repetir la publicación.
- **Ante una regresión**, identificar la última versión estable verificada y comprobar que se pueda recuperar. Con autorización específica para revertir, restaurarla en el mismo proyecto, repetir la verificación y añadir una fila con la versión y el SHA que quedaron activos. Preservar el historial y resolver la divergencia en GitHub por PR antes de sincronizar de nuevo.

## Bitácora de versiones

Cada fila representa un evento confirmado. Usar la última actualización del estado final del despliegue en UTC, con precisión de minuto. Los SHA se abrevian a 12 caracteres cuando son inequívocos. El SHA de GitHub identifica el código compilado y el de Sites identifica la revisión alojada. El signo «—» indica que no se ha verificado la correspondencia con GitHub.

| Fecha y hora UTC | Versión de Sites | SHA de GitHub | SHA de Sites | Resultado | Alcance |
| --- | --- | --- | --- | --- | --- |
| 2026-12-24 00:07 | 1 | — | `bccb954bd1d9` | Publicada | Distribución estática inicial |
| 2026-12-24 00:25 | 2 | — | `e2e5f408aa5d` | Publicada | Vista previa de enlaces y ajuste del área táctil de las cuerdas |
| 2026-12-24 22:23 | 3 | — | `86aed958fc06` | Publicada | Catálogo de 21 acordes, práctica en bucle y metrónomo |
| 2026-12-24 22:25 | 4 | — | `912baeaef414` | Publicada | Escritura de las terceras menores y séptimas con bemoles según el acorde |
| 2026-12-25 02:13 | 5 | `912b93999791` | `26dc67eac13c` | Publicada | Primera sincronización desde GitHub, ajustes de práctica y guía corregida de D, Dm y D7 |
| 2026-12-25 08:05 | 6 | `d1dc13b8c4ea` | `cd19bfcd294b` | Publicada | Catálogo de 36 acordes, enarmonía y editor Crear con exportación a WAV, PDF y MIDI |

Añadir una fila por publicación, reversión o equivalencia verificada. En una equivalencia, conservar el número de versión existente y usar la fecha de la comprobación. Para el SHA de GitHub usar siempre la revisión compilada, nunca el commit posterior que actualiza esta tabla. Conservar las filas anteriores.
