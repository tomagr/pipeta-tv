<div align="center">

# 📖 Pipeta TV

**A little reading challenge before TV time.**
An Android TV / Google TV app that asks kids to read a bit before opening YouTube, Netflix or any app you choose.

[![CI](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![CodeQL](https://github.com/tomagr/pipeta-tv/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/tomagr/pipeta-tv/actions/workflows/codeql.yml)
[![Android coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/tomagr/pipeta-tv/badges/coverage-android.json)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![Web coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/tomagr/pipeta-tv/badges/coverage-web.json)](https://github.com/tomagr/pipeta-tv/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[![Kotlin](https://img.shields.io/badge/Kotlin-2.2-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org)
[![Android TV](https://img.shields.io/badge/Android%20TV-8.0%2B%20(API%2026)-3DDC84?logo=android&logoColor=white)](https://developer.android.com/tv)
[![ktlint](https://img.shields.io/badge/code%20style-ktlint-FF4081?logo=kotlin&logoColor=white)](https://pinterest.github.io/ktlint/)
[![ESLint](https://img.shields.io/badge/lint-ESLint-4B32C3?logo=eslint&logoColor=white)](eslint.config.js)
[![Dependabot](https://img.shields.io/badge/Dependabot-on-025E8C?logo=dependabot&logoColor=white)](.github/dependabot.yml)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

<img src="docs/screenshots/elegir.jpg" width="49%" alt="Challenge: read the sentence and pick the matching picture"> <img src="docs/screenshots/premio.jpg" width="49%" alt="Prize for winning the challenge: an owl">

</div>

## What it does

When a kid opens a locked app, Pipeta TV steps in with a short challenge. Solve it and they win that game mode's prize for their collection, and the TV stays unlocked for as long as you set; miss it and another one comes up.

| Mode | How it's played | Prize |
|---|---|---|
| 📖 **Read and pick** | Read a word or a sentence and pick the matching picture. | 🦉 owl |
| 🔤 **Spell the word** | Listen to a word and spell it by picking letters. | 🧩 puzzle piece |
| 🎤 **Read out loud** | Read a sentence into the remote's microphone; each word read correctly lights up. | 🦜 parrot |
| 📷 **Family photos** | Read a sentence about a family photo and pick the right one. The photos are yours and never leave your computer and your TV. | 💖 heart |

Everything works with the remote (arrows and OK), and the TV reads the instructions out loud.

<img src="docs/screenshots/armar.jpg" width="100%" alt="Challenge: listen and spell the word">

### 🌐 Languages

Spanish, English, Portuguese, French, German and Italian: the texts, the game's words and sentences, the voice and the microphone. It starts in the TV's language (or Spanish) and can be changed from the parent panel. Translations live in [`i18n.js`](app/src/main/assets/i18n.js) and the game words in [`content.js`](app/src/main/assets/content.js); a test checks that every language has the same keys.

## For grown-ups

<img src="docs/screenshots/panel.jpg" width="100%" alt="Parent panel with reading stats">

- **What gets locked:** pick the apps, how many challenges are needed and how long the TV stays unlocked.
- **Grown-up mode:** one button unlocks the TV for 3 hours with no challenges, then it locks again by itself.
- **How reading is going:** every answer is stored **only on the TV**, and the panel shows the first-try rate per mode, the last 14 days, the hardest and easiest words, the letters mixed up while spelling, and a suggestion to raise or lower the level.
- **On/off switch:** turn Pipeta TV off and it stays off, even after a reboot, until you turn it on again. Handy for a TV at the grandparents' house.
- **Optional PIN** to open the settings.
- **Shortcuts:** <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd> approves the current challenge (for example after hearing them read it), without awarding a prize.

<img src="docs/screenshots/estadisticas.jpg" width="100%" alt="Hardest and easiest words, and letters mixed up while spelling">

## Installation

You need an Android TV or Google TV with [wireless debugging](https://developer.android.com/tools/adb#connect-to-a-device-over-wi-fi) turned on, and the Android SDK with JDK 17.

```bash
./gradlew assembleDebug
adb connect <tv-ip>:<port>
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Lets the "Turn on Pipeta TV" button enable the accessibility service without going through Settings
adb shell pm grant com.familia.pipetatv android.permission.WRITE_SECURE_SETTINGS
```

It also works without that last permission: the button takes you to **Settings → Accessibility** to turn it on by hand.

### ⚡ Quick setup with an AI coding agent

Open this repo in [Claude Code](https://claude.com/claude-code), [OpenAI Codex](https://openai.com/codex) or any coding agent that can run shell commands, and paste:

```text
Set up Pipeta TV (this repo) on my Android TV / Google TV. Work step by step and tell me what you're doing.

1. Check the prerequisites: JDK 17, the Android SDK and adb. If something is missing, tell me how to install it
   on my OS (don't install system software without asking). Create local.properties with sdk.dir if needed.
2. Build: ./gradlew assembleDebug. If it fails, read the error and fix the setup, not the app code.
3. Connect to the TV: ask me for the IP and port shown in the TV's Settings → System → Developer options →
   Wireless debugging (pair first with `adb pair` if the TV asks for a pairing code). Then `adb connect`.
   Before sending anything to the TV, check that nobody is watching it
   (`adb shell dumpsys activity activities | grep ResumedActivity`) and ask me if an app is playing.
4. Install: adb install -r app/build/outputs/apk/debug/app-debug.apk
   and grant: adb shell pm grant com.familia.pipetatv android.permission.WRITE_SECURE_SETTINGS
5. Open the app on the TV and tell me to press "Turn on Pipeta TV", pick the apps to lock and the language.
6. Ask me if I want to use my own family photos. If yes, ask for a local folder and the names and nicknames of
   the people in them. Pick 30–100 photos where something fun is happening and leave out any photo where someone
   isn't fully dressed (copy the chosen ones to a temporary folder), then run `npm run photos -- <that folder>`:
   it resizes them, strips all metadata and lists them in app/src/main/assets/photos/fotos.js.
   Fill in APODOS and write one short, easy-to-read sentence per photo in the game's language, using {key}
   placeholders for names (see docs/fotos.example.js); look at each photo to describe what's happening and
   ask me who is who when unsure. Show me 10 sentences to review, then rebuild and reinstall.

Never commit or push photos, names, nicknames, IP addresses or anything under photos/ or assets/brand/
(they're in .gitignore; keep it that way). When done, run npm ci && npm test and ./gradlew testDebugUnitTest
to confirm everything still passes, and give me a short summary.
```

### 📷 Use your own family photos (optional)

The "Family photos" mode works with **your** photos: kids read a sentence about something that happened in your family and pick the right picture.

<img src="docs/screenshots/fotos.jpg" width="100%" alt="Family photos challenge: read the sentence about the family and pick the matching photo">

One command imports them:

```bash
npm ci
npm run photos -- ~/Pictures/family     # any folder (subfolders too): JPG, PNG, WebP, HEIC…
```

It fixes the rotation, resizes them to 800 px, **removes all metadata** (GPS location, camera, dates), skips duplicates and burst shots, gives them anonymous names and lists them in `app/src/main/assets/photos/fotos.js`. Then:

1. Open `fotos.js` and put each person's nicknames in `APODOS` (for example `ana: ['Ana', 'Anita']`).
2. Write one short sentence per photo, using `{ana}` where a name goes: `{ana} hugs {leo}`. Photos without a sentence are skipped, so you can go little by little (at least 3 are needed). See [`docs/fotos.example.js`](docs/fotos.example.js).
3. Rebuild and install (`./gradlew assembleDebug` and `adb install -r …`).

Run it again with more photos whenever you like: it only adds what's new and keeps your sentences. Or let an AI agent write the sentences for you with the prompt above.

The photos folder is in `.gitignore`: your photos and your kids' names never end up in the repo. The same goes for `assets/brand/`, where you can put your own icon (`icono.png`), photo (`splash.jpg`) and sound (`splash.mp3`) for the welcome animation.

## How it works

```
GateService (AccessibilityService)
   └─ sees a locked app open while the TV isn't unlocked
      └─ ChallengeActivity ── WebView ── challenge.html / challenge.js
            └─ challenge solved → Prefs.unlock() → reopens the app
SettingsActivity ── WebView ── settings.html / settings.js (panel, stats)
```

- **Android (Kotlin):** the service that watches apps, the WebView screens, speech recognition, text-to-speech and the answer log (`Answers.kt`). The pure rules (unlock times, default settings, joining what the microphone heard) live in [`Rules.kt`](app/src/main/java/com/familia/pipetatv/Rules.kt).
- **UI (HTML/CSS/JS, no frameworks):** the screens live in `app/src/main/assets`. The DOM-free logic (checking what was read, picking distractor photos with no words in common, the stats) is in [`logic.js`](app/src/main/assets/logic.js).
- **Privacy:** no internet, no analytics. Answers stay in the app's private storage on the TV.

## Development

```bash
# Web UI
npm ci
npm run lint            # ESLint
npm test                # tests (node:test)
npm run test:coverage   # with coverage thresholds

# Android
./gradlew ktlintCheck lintDebug            # style and Android Lint
./gradlew testDebugUnitTest koverVerifyApp # JUnit tests and minimum coverage
./gradlew assembleDebug
```

To preview the screens in a browser: `cd app/src/main/assets && python3 -m http.server`, then open `challenge.html` or `settings.html` (they include a stub of the Android bridge).

Every push to `main` and every pull request runs on GitHub Actions: ktlint, Android Lint, the Kotlin and JS tests with coverage (published as badges on the `badges` branch), the APK build (kept as an artifact) and CodeQL security analysis.

## License

[MIT](LICENSE)
