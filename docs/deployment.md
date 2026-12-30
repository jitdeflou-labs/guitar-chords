# Sincronización con ChatGPT Sites

GitHub conserva el código fuente de Guitar Chords. ChatGPT Sites sirve la compilación estática. La publicación es semiautomática y va de `main` al sitio existente. Integrar un PR deja el sitio publicado sin cambios.

## Flujo de colaboración

ChatGPT, Codex y Dot comparten el trabajo mediante el pull request (PR) de GitHub dentro de sus respectivos permisos. Al retomar la tarea, consultar el diff, los resultados y el SHA actual del PR.

### Trabajo por sprints

Durante el sprint, ChatGPT desarrolla, prueba e incorpora los comentarios de uso en la nube. Cada cambio pasa por un PR y por la revisión manual del responsable. Se puede repetir el ciclo de desarrollo y publicación sin sincronizar la copia local después de cada merge o despliegue. Cada publicación requiere autorización explícita, verificación, evidencia y su propio registro.

Al cerrar el sprint, ChatGPT reúne el trabajo del período en una sola entrega privada para Codex. El responsable decide cuándo transferirla y solicitar la sincronización local.

### Desarrollo

> Desarrolla el cambio y prepara el PR.

Partir de `main` actualizado, crear una rama para el cambio y seguir las [reglas de validación](../AGENTS.md#cambios-y-revisión). Abrir el PR hacia `main` con el alcance, cómo probarlo, los resultados y los riesgos pendientes. Entregar el enlace y el SHA probado. Dejar el PR abierto.

### Revisión manual e integración

Aplicar la [política de revisión manual](../AGENTS.md#revisión-manual-obligatoria) a todos los PR, incluidos los de documentación y bitácora.

1. El responsable del proyecto revisa el diff completo, los resultados y el SHA actual. Si se añaden cambios, vuelve a revisar el PR antes de aprobarlo.
2. Una revisión técnica adicional puede ayudar a detectar fallos de audio, gestos táctiles o exportación. Es opcional salvo que se solicite o la exijan las reglas de la rama. El informe complementa la revisión del responsable.
3. Una vez aprobado el cambio y satisfechas las comprobaciones, el responsable hace el merge manualmente y elimina la rama provisional. Los agentes dejan estas dos acciones al responsable. Si solo cambió documentación sin efecto en la distribución, el flujo termina aquí.

### Publicación

> Autorizo cerrar el ciclo de publicación del PR indicado.

El merge por sí solo no autoriza la publicación. Esta instrucción autoriza el despliegue del cambio ya integrado, su verificación y la preparación del PR de la bitácora. Si se solicita una operación aislada, limitarse a ella.

1. Identificar un único PR por su enlace, número o contexto inequívoco. Confirmar que se integró en `main`. Si sigue abierto o se cerró sin integrar, detenerse e informar sin desplegar.
2. Verificar el diff, el SHA revisado, las pruebas y la presencia del cambio en `main`. Revisar los commits posteriores. Ante cambios sin revisar o fuera del alcance autorizado, comprobaciones fallidas o evidencia insuficiente, detenerse y explicar qué falta.
3. Aplicar el [protocolo de despliegue](#1-identificar-el-origen-y-el-destino) de las secciones 1 a 4. Si la versión activa ya está vinculada a GitHub y solo cambió documentación sin efecto en la distribución, terminar sin desplegar ni crear otro registro. Si se interrumpió una publicación, consultar primero su estado y reanudar desde el paso pendiente.
4. Comunicar los enlaces a los PR, la versión activa, los SHA y cualquier paso pendiente. Conservar la evidencia para el [cierre del sprint](#cierre-del-sprint).

### Control de la bitácora

El PR documental acredita un evento que ya ocurrió. La comprobación consiste en cotejar el registro con la evidencia de publicación, equivalencia o reversión. La fila queda fuera de `dist/`. Volver a desplegar generaría otro evento que habría que registrar.

- Buscar primero la fila en `main` y en los PR abiertos. Si ya está integrada y es correcta, terminar. Si existe un PR para ese evento, reutilizarlo. Evitar duplicados.
- Antes de entregar el PR para revisión, confirmar que el diff completo añade **una sola fila** en la tabla de este archivo, sin otras modificaciones ni eliminaciones. Cotejar fecha UTC, versión, SHA del código compilado, SHA de Sites, resultado y alcance con la evidencia. El commit documental tendrá su propio SHA.
- Entregar el enlace, el SHA y la evidencia al responsable. Dejar el PR abierto para su revisión y merge manual, incluso si solo añade la fila correcta. Informar de cualquier discrepancia. Tras la integración, comprobar la fila en `main` sin volver a desplegar.

### Cierre del sprint

> Cerremos el sprint de Guitar Chords.

ChatGPT consulta GitHub y Sites en modo de lectura. Esta instrucción solo prepara la entrega. No autoriza merges, eliminación de ramas, publicaciones ni cambios en la copia local.

1. **Delimitar el sprint.** Tomar como inicio el cierre anterior o el punto acordado con el responsable. Si el alcance es ambiguo, aclararlo antes de dar el paquete por completo. Anotar la fecha UTC y el SHA completo de `main` al cierre.
2. **Resumir el estado.** Enlazar los PR integrados y separar los pendientes. Indicar cambios, validaciones, incidencias y trabajo aún sin publicar. Contrastar la [bitácora](#bitácora-de-versiones) con Sites. Distinguir la publicación activa, la última revisión guardada y el commit de GitHub compilado. Marcar los datos que no se pudieron verificar.
3. **Preparar un único ZIP privado.** Incluir el resumen y los [ZIP originales](#archivo-de-evidencias) de cada despliegue del sprint, incluidas las reversiones. Separarlos por identificador de despliegue para evitar colisiones. Registrar en el resumen la versión, los SHA completos de GitHub y Sites y el SHA-256 de cada ZIP. Verificar el contenido y comunicar el SHA-256 del paquete por separado. Mantenerlo fuera del repositorio y del sitio.
4. **Entregar el paquete y un mensaje para Codex.** Incluir la instrucción «Sincroniza Guitar Chords», identificar la publicación de referencia y pedir que se actualice y verifique el [`dist/` principal](#distribución-local) cuando se ejecute la sincronización. Si falta evidencia, identificar el evento y entregar lo disponible como cierre parcial. El cierre por sí solo no genera filas en la bitácora.

**Sprint sin despliegues.** Entregar solo el resumen y el mensaje. Reutilizar la evidencia de la última publicación confirmada cuando se necesite.

### Sincronización local

> Sincroniza Guitar Chords.

Codex local actualiza la copia de trabajo desde GitHub. Esta instrucción deja intactos los remotos y la publicación. Puede solicitarse al cierre o durante el sprint. El SHA del cierre sirve de referencia. El paso cero fija el objetivo vigente de la sincronización.

**Paso cero en cada ejecución.** Antes de cambiar de rama, integrar o compilar, identificar la copia principal, registrar la rama y el SHA iniciales y verificar el remoto. Ejecutar el bloque del [paso cero](../AGENTS.md#paso-cero) desde la raíz. Si ya se ejecutó para esta solicitud, continuar con el mismo `OBJETIVO`. Leer los documentos con `git show` permite conocer las instrucciones vigentes sin reemplazar los archivos locales.

**Primera vez en una copia antigua.** Si la copia aún desconoce el paso cero, incluir esta indicación en la solicitud inicial.

> Verifica el remoto de Guitar Chords, actualiza la referencia de origin/main con git fetch, fija su SHA y lee AGENTS.md y docs/deployment.md de ese SHA con git show. Aplica únicamente la sincronización local descrita allí.

1. Conservar el SHA completo de `OBJETIVO` entre comandos. Comprobar con `git ls-remote --exit-code origin refs/heads/main` que coincide con la punta remota antes de avanzar. Usar el nombre del remoto verificado en todos los comandos. Si falta un documento, no hay acceso o cambia el SHA, detenerse y explicar el motivo. Al reintentar, repetir el paso cero.
2. Comprobar el estado local y proteger cambios pendientes, archivos sin seguimiento, ramas y otros directorios de trabajo. Ante una operación incompleta o riesgo de pérdida, limitarse al diagnóstico. Si existe `main` local, comprobar su seguimiento y ejecutar `git merge-base --is-ancestor main "$OBJETIVO"` antes de cambiar de rama. Continuar solo si devuelve 0. Si está adelantada o divergió, detenerse sin forzar ni reescribir el historial.
3. En la copia limpia, verificar que `origin/main` sigue en `OBJETIVO`. Seleccionar `main` o crearla con seguimiento de la rama remota si falta. Si está atrasada, ejecutar `git merge --ff-only --no-autostash --no-overwrite-ignore "$OBJETIVO"`. Si ya coincide, omitir la integración.
4. En una copia limpia y aislada de `OBJETIVO`, seguir los [controles de validación](#2-validar-y-compilar) y guardar la salida de `node scripts/distribution-manifest.mjs dist` en un archivo nuevo fuera del repositorio. Si se adjunta un paquete de cierre, comprobar su SHA-256 antes de importar los ZIP originales. Aplicar el [protocolo de archivo](#archivo-de-evidencias) a cada despliegue y comparar el inventario local con la última publicación confirmada, teniendo en cuenta las reversiones.
5. [Actualizar y verificar la distribución local](#distribución-local) incluso si `main` ya estaba al día o el sprint no tuvo despliegues.
6. Indicar el SHA de las instrucciones consultadas. Confirmar que `HEAD`, `main`, su referencia de seguimiento y la punta remota coinciden con `OBJETIVO` y que la copia está limpia. Informar por separado del estado de Git, las pruebas, el inventario del `dist/` principal, la vista previa y la correspondencia con Sites. Indicar si se actualizó, se conservó o se restauró la distribución y qué queda pendiente. Una fila pendiente de integración puede coexistir con una copia local al día.

### Distribución local

Esta tarea corresponde a Codex al recibir la solicitud de sincronización. El cierre en la nube solo prepara la entrega. La validación aislada por sí sola no confirma qué versión sirve la copia principal.

1. **Verificar la candidata.** Usar la distribución generada en la copia aislada de `OBJETIVO` tras superar las pruebas, la compilación y la comprobación de audio. Contrastar su inventario con `saved.sha256` y `candidate.sha256` de la publicación de referencia. Si faltan evidencias, falla una prueba o hay diferencias sin explicar, detener la actualización de `dist/`, conservar la copia anterior e informar del motivo. Si `main` incluye cambios aún sin publicar que explican las diferencias, documentarlas y verificar la copia local contra la candidata sin declarar equivalencia con Sites.
2. **Proteger la copia principal.** Confirmar que `HEAD` y la punta remota siguen en `OBJETIVO` y que el árbol está limpio. Si existe `dist/`, comprobar que Git lo ignora y que solo contiene artefactos generados. Ante enlaces simbólicos, archivos de origen incierto o cambios concurrentes, dejar el directorio intacto e informar. Si el inventario existente ya coincide con el de la candidata, pasar directamente a la verificación final.
3. **Instalar sin mezclar archivos.** Si existe un `dist/` diferente, conservar primero un respaldo temporal fuera del repositorio y verificar su inventario. Si falla el respaldo, detenerse. Instalar la carpeta validada completa en la raíz de la copia principal, sin superponerla a la anterior. Si faltaba `dist/`, crearlo con esa misma distribución.
4. **Verificar el resultado.** Desde la raíz principal, ejecutar `node scripts/distribution-manifest.mjs dist` y exigir las mismas rutas y sumas que en la candidata. Iniciar `pnpm run preview --port 4173 --strictPort` desde esa raíz. Comprobar que se sirven el HTML y los recursos esperados, abrir el catálogo y probar **Crear** según la [guía de validación](validation.md). Detener el servidor de prueba y confirmar que Git sigue limpio.

Si falla la instalación o la verificación de la carpeta recién instalada, apartar la copia fallida. Si había una versión previa, restaurar el respaldo y comprobar su inventario. Ante cambios ajenos, detenerse sin sobrescribirlos y comunicar el bloqueo. Marcar la actualización como pendiente hasta verificar el resultado en la copia principal.

### Archivo de evidencias

**Al publicar.** Por cada despliegue confirmado, incluida una reversión, dejar disponible por un canal privado el ZIP original `guitar-chords-v<N>-evidencia.zip` y comunicar su SHA-256 por separado. Conservar los archivos recuperables o su referencia. Excluir credenciales. Incluir el ZIP en la entrega del sprint. Si falla la entrega, reanudarla sin repetir el despliegue. Una equivalencia sin despliegue reutiliza la evidencia de la versión correspondiente.

| Archivo del ZIP | Función |
| --- | --- |
| `despliegue.json` | Identifica el repositorio, el SHA completo compilado, el proyecto, la versión, el SHA completo de Sites, el despliegue, el resultado y la hora UTC. Registra el SHA-256 y el número de entradas de cada inventario. |
| `saved.sha256` | Inventario de la revisión recuperada de Sites que se publicó. |
| `candidate.sha256` | Inventario de la distribución compilada para esa publicación. |
| `active.sha256` | Inventario anterior al despliegue. Sirve para revisar el cambio. |

**En cada sincronización local**, Codex sigue estos pasos incluso si Git ya está al día.

1. Identificar la publicación por proyecto, versión y SHA de Sites con la [bitácora](#bitácora-de-versiones) y la evidencia disponible. Considerar reversiones. Si no se puede consultar Sites, indicar qué versión documentada se compara y dejar pendiente la confirmación en vivo.
2. Consultar primero el archivo privado persistente. Usar `GUITAR_CHORDS_EVIDENCE_DIR` si está definido o, en macOS, la carpeta `Guitar Chords/Evidence` de Application Support del usuario. Mantenerlo fuera del repositorio, de `dist/` y del sitio. Si falta el ZIP, revisar los adjuntos o la ubicación indicada antes de solicitarlo. Archivar también los paquetes históricos recibidos tras verificar cada uno contra su propio evento.
3. Comprobar la integridad del ZIP y contrastar su SHA-256 con el comunicado al entregarlo cuando esté disponible. Leer los archivos como datos. Cotejar `github.sha` y `sites.current` de `despliegue.json` con el evento de publicación y los SHA de la bitácora. Resolver abreviaturas solo si son inequívocas. Verificar las sumas y recuentos de los inventarios. El nombre del ZIP no acredita su origen.
4. Guardar cada ZIP validado sin modificar bajo `v<N>/<id-despliegue>/` con su SHA-256 calculado. Verificar la copia y su suma en cada consulta. Reutilizar copias idénticas. Ante dos contenidos para el mismo evento, conservar el original, informar del conflicto y suspender esa comparación. No borrar evidencias anteriores.
5. Comparar el inventario local completo con `saved.sha256` y `candidate.sha256`. Confirmar equivalencia solo si coinciden todas las rutas y sumas de los tres inventarios. Informar de archivos faltantes, sobrantes o modificados. El SHA de `main` puede haber avanzado por cambios documentales.

Si falta evidencia, está dañada o es ambigua, completar las comprobaciones locales seguras y marcar la equivalencia como pendiente. Informar del ZIP consultado, su SHA-256 y el resultado. No sustituir la evidencia por el inventario local ni por descargas del sitio público. Para publicar siguen vigentes los controles de las secciones 1 a 4.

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
5. Conservar fuera del repositorio y del sitio el inventario, los archivos recuperables o su referencia verificable, el SHA completo de GitHub usado para compilar, el proyecto, la versión y el SHA completo de Sites. Para cada despliegue, incluir su identificador, estado final y hora UTC. Preparar y conservar en privado el [ZIP de evidencias](#archivo-de-evidencias) de cada despliegue. Informar de ambas revisiones, resultado, URL y audiencia. Aplicar el [control de la bitácora](#control-de-la-bitácora). Si falta la fila y no existe un PR para ese evento, proponerla en un PR documental independiente.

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
| 2026-12-26 23:59 | 7 | `d646e753328e` | `534d7542248a` | Publicada | Cifra de 4/4, barras de compás y repetición en pantalla y PDF, y metrónomo en Crear |
| 2026-12-27 00:42 | 8 | `d0b7e3224c45` | `f246f715284f` | Publicada | Cifrado interactivo en Crear, limpieza y restauración, avisos de corrección y arpegio al pulso |
| 2026-12-29 04:44 | 9 | `822c16a48953` | `04250ae4cf6c` | Publicada | Batería táctil en Crear, grabación en bucle con precuenta y cuantización, acompañamiento y exportación a WAV y MIDI |
| 2026-12-30 01:15 | 10 | `0719ae03f79f` | `e7db28b399fe` | Publicada | Grabación de batería por capas, secuenciador de semicorcheas y edición en tiempo real de patrones de 1, 2 y 4 compases |

Añadir una fila por publicación, reversión o equivalencia verificada. En una equivalencia, conservar el número de versión existente y usar la fecha de la comprobación. Para el SHA de GitHub usar siempre la revisión compilada, nunca el commit posterior que actualiza esta tabla. Conservar las filas anteriores.
