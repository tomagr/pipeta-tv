<div align="center">

# 📖 Pipeta TV

**Antes de ver la tele, un desafío de lectura.**
Una app para Android TV / Google TV que pide leer un poquito antes de abrir YouTube, Netflix o lo que elijas.

[![CI](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![CodeQL](https://github.com/tomagr/pipeta-tv/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/tomagr/pipeta-tv/actions/workflows/codeql.yml)
[![Android coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/tomagr/pipeta-tv/badges/coverage-android.json)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![Web coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/tomagr/pipeta-tv/badges/coverage-web.json)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[![Kotlin](https://img.shields.io/badge/Kotlin-1.9-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org)
[![Android TV](https://img.shields.io/badge/Android%20TV-8.0%2B%20(API%2026)-3DDC84?logo=android&logoColor=white)](https://developer.android.com/tv)
[![ktlint](https://img.shields.io/badge/code%20style-ktlint-FF4081?logo=kotlin&logoColor=white)](https://pinterest.github.io/ktlint/)
[![ESLint](https://img.shields.io/badge/lint-ESLint-4B32C3?logo=eslint&logoColor=white)](eslint.config.js)
[![Dependabot](https://img.shields.io/badge/Dependabot-on-025E8C?logo=dependabot&logoColor=white)](.github/dependabot.yml)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

<img src="docs/screenshots/elegir.jpg" width="49%" alt="Desafío: leé y elegí el dibujo"> <img src="docs/screenshots/premio.jpg" width="49%" alt="Premio por ganar el desafío: un búho">

</div>

## Qué hace

Cuando el chico abre una app bloqueada, Pipeta TV se pone adelante con un desafío corto. Si lo resuelve gana el premio de ese modo de juego para su colección y la tele queda libre el tiempo que configures; si no, viene otro.

| Modo | Cómo se juega | Premio |
|---|---|---|
| 📖 **Leer y elegir** | Lee una palabra o una frase y elige el dibujo que corresponde. | 🦉 búho |
| 🔤 **Armar la palabra** | Escucha una palabra y la arma tocando letras. | 🧩 pieza |
| 🎤 **Leer en voz alta** | Lee una frase al micrófono del control; se marca cada palabra que dijo bien. | 🦜 loro |
| 📷 **Fotos de la familia** | Lee una frase sobre una foto de la familia y elige cuál es. Las fotos son tuyas y nunca salen de tu compu y tu tele. | 💖 corazón |

Todo se maneja con el control remoto (flechas y OK) y la tele lee en voz alta las consignas.

<img src="docs/screenshots/armar.jpg" width="100%" alt="Desafío: escuchá y armá la palabra">

### 🌐 Idiomas

Español, English, Português, Français, Deutsch e Italiano: los textos, las palabras y frases del juego, la voz y el micrófono. Arranca en el idioma de la tele (o en español) y se cambia desde el panel. Las traducciones están en [`i18n.js`](app/src/main/assets/i18n.js) y las palabras en [`content.js`](app/src/main/assets/content.js); un test verifica que todos los idiomas tengan las mismas claves.

## Para los adultos

<img src="docs/screenshots/panel.jpg" width="100%" alt="Panel de control parental con estadísticas">

- **Qué se bloquea:** elegís las apps, cuántos desafíos hacen falta y cuánto tiempo queda libre la tele.
- **Modo adultos:** un botón deja la tele libre 3 horas sin desafíos y se vuelve a activar sola.
- **Cómo viene leyendo:** cada respuesta queda guardada **solo en la tele**, y el panel muestra el porcentaje de aciertos a la primera por modo, los últimos 14 días, las palabras que más le cuestan y las que le salen fácil, las letras que confunde al armar palabras y un consejo para subir o bajar el nivel.
- **PIN opcional** para entrar a la configuración.
- **Atajos:** <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd> da el desafío por bueno (por ejemplo después de escucharlo leer), sin sumar premio.

<img src="docs/screenshots/estadisticas.jpg" width="100%" alt="Lo que más le cuesta, lo que le sale fácil y las letras que confunde">

## Instalación

Necesitás una tele con Android TV o Google TV, la [depuración inalámbrica](https://developer.android.com/tools/adb#connect-to-a-device-over-wi-fi) activada y el SDK de Android con JDK 17.

```bash
./gradlew assembleDebug
adb connect <ip-de-la-tele>:<puerto>
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Permite que el botón "Activar Pipeta TV" encienda el servicio de accesibilidad sin pasar por los ajustes
adb shell pm grant com.familia.pipetatv android.permission.WRITE_SECURE_SETTINGS
```

Sin ese último permiso funciona igual: el botón te lleva a **Ajustes → Accesibilidad** para activarlo a mano.

### Fotos de la familia (opcional)

1. Copiá [`docs/fotos.example.js`](docs/fotos.example.js) a `app/src/main/assets/photos/fotos.js`.
2. Poné tus fotos `.jpg` en esa misma carpeta (unos 600–800 px alcanzan; sacales la ubicación GPS).
3. Escribí una frase por foto con `{clave}` donde va el nombre y los apodos de cada uno en `APODOS`.

La carpeta `photos/` está en `.gitignore`: tus fotos y los nombres de tus chicos nunca se suben al repo. Lo mismo pasa con `assets/brand/`, donde podés poner un ícono (`icono.png`), una foto (`splash.jpg`) y un sonido (`splash.mp3`) propios para la animación de bienvenida.

## Cómo funciona

```
GateService (AccessibilityService)
   └─ ve que se abrió una app bloqueada y la tele no está libre
      └─ ChallengeActivity ── WebView ── challenge.html / challenge.js
            └─ el desafío sale bien → Prefs.unlock() → vuelve a abrir la app
SettingsActivity ── WebView ── settings.html / settings.js (panel, estadísticas)
```

- **Android (Kotlin):** el servicio que vigila las apps, las pantallas WebView, el reconocimiento de voz, la voz (TTS) y el registro de respuestas (`Answers.kt`). Las reglas puras (tiempos de desbloqueo, configuración por defecto, cómo se junta lo que escuchó el micrófono) están en [`Rules.kt`](app/src/main/java/com/familia/pipetatv/Rules.kt).
- **Interfaz (HTML/CSS/JS sin frameworks):** las pantallas viven en `app/src/main/assets`. La lógica sin DOM (comparar lo leído, elegir fotos distractoras sin palabras en común, las estadísticas) está en [`logic.js`](app/src/main/assets/logic.js).
- **Privacidad:** no hay internet ni analytics. Las respuestas quedan en el almacenamiento privado de la app en la tele.

## Desarrollo

```bash
# Interfaz web
npm ci
npm run lint            # ESLint
npm test                # tests (node:test)
npm run test:coverage   # con cobertura y mínimos

# Android
./gradlew ktlintCheck lintDebug           # estilo y Android Lint
./gradlew testDebugUnitTest koverVerifyApp # tests JUnit y cobertura mínima
./gradlew assembleDebug
```

Para ver las pantallas en el navegador: `cd app/src/main/assets && python3 -m http.server`, y abrí `challenge.html` o `settings.html` (traen un stub del puente con Android).

Cada push a `main` y cada pull request corren en GitHub Actions: ktlint, Android Lint, los tests de Kotlin y de JS con cobertura (publicada como badge en la rama `badges`), el build del APK (queda como artefacto) y el análisis de seguridad de CodeQL.

## Licencia

[MIT](LICENSE)
