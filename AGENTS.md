# Guía de trabajo

Estas instrucciones se aplican a todo el repositorio.

## Tres instrucciones de trabajo

GitHub conserva el código fuente. ChatGPT y Codex pueden iniciar un cambio. Cualquier persona o herramienta con los permisos adecuados puede continuar desde el pull request (PR) y sus comprobaciones. Los ejemplos describen el alcance de cada solicitud. El texto de este archivo por sí solo no autoriza acciones.

| Instrucción | Responsable habitual | Resultado |
| --- | --- | --- |
| «Desarrolla el cambio y prepara el PR» | ChatGPT o Codex | Rama desde `main`, validación y PR abierto para revisión. Terminar antes de integrar o publicar. |
| «Autorizo cerrar el ciclo de publicación del PR indicado» | ChatGPT | Verificar e integrar ese PR, publicar desde `main` si corresponde y verificar el sitio. Integrar el PR de la bitácora solo si añade la fila confirmada de ese evento y nada más. |
| «Sincroniza Guitar Chords» | Codex local | Actualizar la copia local de `main` por avance rápido, validar y comunicar el estado. Mantener GitHub y Sites intactos. |

Seguir el [flujo de colaboración](docs/deployment.md#flujo-de-colaboración). Ejecutar solo el alcance solicitado. Si falta acceso, informar del paso pendiente y compartir las referencias disponibles. Nunca compartir credenciales.

## Cambios y revisión

- Trabajar en una rama de propósito único y presentar los cambios mediante un PR hacia `main`. Conservar el trabajo local ajeno a la tarea.
- Editar el código y los recursos originales. La carpeta `dist/` se genera al compilar y queda fuera del historial de este repositorio.
- Usar la versión de Node.js admitida y la versión de pnpm fijada en `package.json`. Instalar con `pnpm install --frozen-lockfile`.
- Para cambios de aplicación, ejecutar `pnpm test` y `pnpm run build`. Seguir las [pruebas de validación](docs/validation.md) que correspondan al cambio. Para cambios solo documentales, verificar enlaces, ejemplos y formato del diff.
- Resumir el alcance, las pruebas realizadas y las limitaciones. Distinguir los resultados observados de las comprobaciones pendientes.
- Una revisión termina con un informe. Si se autoriza solo la integración de un PR, terminar en `main`. Reservar la publicación para una solicitud explícita y aplicar el [protocolo de despliegue](docs/deployment.md#1-identificar-el-origen-y-el-destino).
- Si hay cambios exclusivos en Sites, preservarlos y reconciliarlos con el código fuente mediante un PR antes de publicar.
- Mantener la documentación, los commits y los PR en lenguaje técnico e impersonal. Omitir nombres personales, conversaciones, identificadores de cuenta, rutas locales y credenciales.
