# Review de Pipeta TV

App de Android TV para que un chico aprenda a leer. Lógica de la UI en `app/src/main/assets/` (JS, WebView) y reglas de Android en `Rules.kt`. Repo público.

Es Important:
- Datos personales o de la familia en lo versionado: fotos, nombres de chicos, datos de la red, claves o keystores. Esas carpetas viven en `.gitignore` (ver README); un cambio que las desprotege o las referencia es Important.
- Bugs de correctness en `logic.js` / `Rules.kt`: puntaje, avance de nivel, modos de juego, o un estado que deja al chico trabado.
- Algo que no se maneja con el control remoto (flechas y OK), o que pide internet cuando la app es offline por diseño.
- Seguridad del WebView (carga de contenido externo, JS bridge expuesto) y permisos nuevos en el manifest.
- Workflows de `.github/` que amplían permisos o exponen secretos.

Cada hallazgo Important cita archivo y línea y explica cómo falla. Sin evidencia, no es Important.

Saltear: `package-lock.json`, `build/`, archivos generados, y lo que ya chequean la CI (ktlint, Android Lint, ESLint, tests y umbrales de cobertura).

Style and naming are a Nit. Report five of those at most.
