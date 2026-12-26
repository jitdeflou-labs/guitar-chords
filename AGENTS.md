# Guía de trabajo

Estas instrucciones se aplican a todo el repositorio.

## Entornos de trabajo

- **ChatGPT:** explorar, diseñar y definir cambios; preparar PR y ejecutar el ciclo de publicación cuando esté autorizado.
- **Codex:** implementar, probar y validar cambios en el entorno de ejecución correspondiente; sincronizar la copia local cuando se solicite.
- **Dot:** coordinar solicitudes, transferir contexto verificable entre entornos y dar seguimiento a los PR, las validaciones y los pasos pendientes. Puede preparar cambios documentales o coordinar su ejecución dentro del alcance autorizado.

Son entornos complementarios, no una única sesión ni un conjunto de permisos compartidos. Transferir el contexto mediante referencias al repositorio, PR, SHA, resultados de pruebas y decisiones vigentes. Verificar el acceso real antes de actuar; no asumir que una autorización, una prueba o un cambio realizado en un entorno se aplica automáticamente a otro.

## Cuatro instrucciones de trabajo

GitHub conserva el código fuente. ChatGPT, Codex y Dot pueden iniciar o coordinar un cambio dentro de su alcance. El pull request (PR) y sus comprobaciones permiten retomar el trabajo en otro entorno. Los ejemplos describen el alcance de cada solicitud. El texto de este archivo por sí solo no autoriza acciones.

Durante el sprint, ChatGPT desarrolla y prueba los cambios en la nube. La copia local puede actualizarse al cierre o antes si se solicita. Cada publicación conserva su propia evidencia aunque la transferencia a Codex se haga una sola vez por sprint.

| Instrucción | Responsable habitual | Resultado |
| --- | --- | --- |
| «Desarrolla el cambio y prepara el PR» | ChatGPT, Codex o Dot según su alcance | Rama desde `main`, validación y PR abierto para revisión. Terminar antes de integrar o publicar. |
| «Autorizo cerrar el ciclo de publicación del PR indicado» | ChatGPT | Confirmar que el responsable ya integró el PR en `main`. Publicar si corresponde, verificar el sitio y conservar en privado el ZIP de cada despliegue con su SHA-256. Dejar el PR de cada nuevo registro abierto para revisión manual. |
| «Cerremos el sprint de Guitar Chords» | ChatGPT | Preparar el [cierre del sprint](docs/deployment.md#cierre-del-sprint) con un resumen y un mensaje para Codex. Si hubo despliegues, adjuntar un único paquete privado de evidencias. Incluir en el mensaje la actualización y verificación de `dist/` para la próxima sincronización. Dejar GitHub, Sites y la copia local intactos. |
| «Sincroniza Guitar Chords» | Codex local | Ejecutar el [paso cero](#paso-cero) antes de actualizar `main` por avance rápido. Archivar los [ZIP verificados](docs/deployment.md#archivo-de-evidencias) fuera del repositorio. [Actualizar y verificar el `dist/` principal](docs/deployment.md#distribución-local) incluso si Git ya está al día. Mantener GitHub y Sites intactos. |

Seguir el [flujo de colaboración](docs/deployment.md#flujo-de-colaboración). Ejecutar solo el alcance solicitado. Si falta acceso, informar del paso pendiente y compartir las referencias disponibles. Nunca compartir credenciales.

## Revisión manual obligatoria

En este repositorio público, el responsable del proyecto revisa y aprueba personalmente la última versión de **cada PR**, incluidos los de documentación y bitácora. Solo el responsable realiza el merge y elimina la rama provisional después de la integración. Si cambia el SHA del PR, debe revisar la nueva versión.

ChatGPT, Codex y Dot pueden preparar cambios, validarlos, abrir PR y aportar revisiones técnicas. Deben dejar los PR abiertos. No pueden integrar PR, activar el merge automático, escribir directamente en `main` ni eliminar ramas provisionales. Publicar en Sites requiere autorización explícita e independiente del merge.

## Paso cero

En cada sincronización local, incluso si la copia parece al día, verificar primero que el remoto corresponde a `jitdeflou-labs/guitar-chords`. Desde la raíz, sustituir `origin` por el nombre verificado si difiere. Antes de cambiar de rama o de actualizar archivos, obtener la punta de `origin/main` y leer ambos documentos de ese mismo commit.

```sh
git fetch --no-prune --no-tags origin refs/heads/main:refs/remotes/origin/main &&
OBJETIVO=$(git rev-parse --verify 'refs/remotes/origin/main^{commit}') &&
git show "${OBJETIVO}:AGENTS.md" &&
git show "${OBJETIVO}:docs/deployment.md"
```

Si falla algún comando, detener la sincronización. No recurrir a instrucciones en caché. Seguir la sección [Sincronización local](docs/deployment.md#sincronización-local) de la revisión leída, dentro del alcance autorizado. Si hay un conflicto de instrucciones o cambia el objetivo, detenerse antes de modificar la copia e informar del motivo.

## Cambios y revisión

- Trabajar en una rama de propósito único y presentar los cambios mediante un PR hacia `main`. Conservar el trabajo local ajeno a la tarea.
- Editar el código y los recursos originales. La carpeta `dist/` se genera al compilar y queda fuera del historial de este repositorio.
- Usar la versión de Node.js admitida y la versión de pnpm fijada en `package.json`. Instalar con `pnpm install --frozen-lockfile`.
- Para cambios de aplicación, ejecutar `pnpm test` y `pnpm run build`. Seguir las [pruebas de validación](docs/validation.md) que correspondan al cambio. Para cambios solo documentales, verificar enlaces, ejemplos y formato del diff.
- Resumir el alcance, las pruebas realizadas y las limitaciones. Distinguir los resultados observados de las comprobaciones pendientes.
- Una revisión termina con un informe. Reservar la publicación para una solicitud explícita y aplicar el [protocolo de despliegue](docs/deployment.md#1-identificar-el-origen-y-el-destino).
- Si hay cambios exclusivos en Sites, preservarlos y reconciliarlos con el código fuente mediante un PR antes de publicar.
- Mantener la documentación, los commits y los PR en lenguaje técnico e impersonal. Omitir nombres personales, conversaciones, identificadores de cuenta, rutas locales y credenciales.
