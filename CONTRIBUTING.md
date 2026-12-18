# Cómo contribuir

¡Gracias por querer sumar! Pipeta TV es chico a propósito: sin frameworks, sin internet y fácil de entender.

1. Abrí un issue contando qué querés cambiar, sobre todo si es un modo de juego nuevo.
2. Hacé un fork y una rama desde `main`.
3. Antes de abrir el pull request, corré lo mismo que corre la CI:
   ```bash
   npm ci && npm run lint && npm run test:coverage
   ./gradlew ktlintCheck lintDebug testDebugUnitTest koverVerifyApp assembleDebug
   ```
4. Si agregás lógica, que tenga tests: la de la interfaz va en `logic.js` (tests en `test/`) y la de Android en `Rules.kt` (tests en `app/src/test`).

## Reglas

- **Nada personal en el repo:** ni fotos, ni nombres de chicos, ni datos de tu red. Las fotos de la familia y la marca propia van en carpetas que están en `.gitignore` (ver el README).
- Los textos que ve el chico están en español rioplatense, cortos y con buena ortografía (es un juego para aprender a leer).
- Todo tiene que poder manejarse con el control remoto: flechas y OK.
