# Guía de trabajo

Estas instrucciones se aplican a todo el repositorio.

## Cambios y revisión

- GitHub conserva el código fuente. Trabajar en una rama de propósito único y presentar los cambios mediante un pull request (PR) hacia `main`. Conservar el trabajo local ajeno a la tarea.
- Editar el código y los recursos originales. La carpeta `dist/` se genera al compilar y queda fuera del historial de este repositorio.
- Usar la versión de Node.js admitida y la versión de pnpm fijada en `package.json`. Instalar con `pnpm install --frozen-lockfile`.
- Para cambios de aplicación, ejecutar `pnpm test` y `pnpm run build`. Seguir las [pruebas de validación](docs/validation.md) que correspondan al cambio. Para cambios solo documentales, verificar enlaces, ejemplos y formato del diff.
- Resumir el alcance, las pruebas realizadas y las limitaciones. Distinguir los resultados observados de las comprobaciones pendientes.

## Publicación

- Tratar la integración de un PR y la publicación en ChatGPT Sites como operaciones independientes. Ejecutar cada una solo cuando se solicite. Una revisión termina con el informe.
- Al recibir una solicitud de sincronización, seguir el [protocolo de despliegue y la bitácora](docs/deployment.md). Publicar únicamente una compilación verificada de `main` en el sitio existente.
- Si hay cambios exclusivos en Sites, preservar la versión en línea y resolver las diferencias en el código fuente mediante un PR antes de publicar.
- Mantener la documentación, los commits y los PR en lenguaje técnico e impersonal. Omitir nombres personales, conversaciones, identificadores de cuenta, rutas locales y credenciales.
