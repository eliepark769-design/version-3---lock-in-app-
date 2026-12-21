# LOCK-IN METER

An app for students: log your real stats (screen time, lifts, GPA, sleep…), get a Lock-In Score (0–100), a tier and a dramatic padlock reveal.
Built with Expo (React Native) + TypeScript + Expo Router, in the "minimal and mysterious" style.

## Run it on your phone (Expo Go)

1. **On your computer**, install [Node.js LTS](https://nodejs.org) (version 20 or newer).
2. Get this project folder onto your computer, open a terminal in it, and install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npx expo start
   ```
   A QR code appears in the terminal.
4. **On your phone**, install **Expo Go** (App Store or Google Play). It must be the latest version, since this project uses Expo SDK 58.
5. Make sure your phone and computer are on the **same Wi-Fi**.
6. Scan the QR code:
   - **iPhone:** open the Camera app and point it at the QR code, then tap the banner.
   - **Android:** open Expo Go and tap **Scan QR code**.
7. The app opens. Edits you save on your computer appear on the phone right away.

**If it won't connect** (common on campus or office Wi-Fi), restart with a tunnel:
```bash
npx expo start --tunnel
```

### See the padlock reveal without doing the quiz
On the start screen, tap **preview reveal** (shown only while developing). It plays the reveal with a fake score; when it ends, the **Replay as** buttons replay it at each tier.

## What's in the app

| Screen | File |
|---|---|
| Boot ("How locked in are you?") | `src/app/index.tsx` |
| Onboarding 1: consent + optional demographics | `src/app/consent.tsx` |
| Onboarding 2: pick your arenas (they count 2×) | `src/app/arenas.tsx` |
| Onboarding 3: stat sheets (physical, academic/career, screen/social, mind) + bigback bonus | `src/app/quiz.tsx` |
| Padlock reveal | `src/app/reveal.tsx`, `src/components/RevealSequence.tsx` |
| Classification report + sharing + past scans | `src/app/results.tsx` |
| How we score | `src/app/how.tsx` |

## Change the stats

Everything lives in **`config/quiz.ts`**: each stat, where to find it, its point bands (men's and women's for lifts and run times), arena weights, tiers and their one-liners, tips, bigback labels and the consent-screen demographics. The screens read from it, and "How we score" is generated from it.

## Design system

- `src/theme/index.ts`: colors, fonts (Instrument Serif + IBM Plex Mono), spacing, glow styles.
- `src/components/ui.tsx`: `Screen`, `Panel` (title bar + corner brackets), `DataRow`, `GridBackground`, `Scanlines`, `TerminalButton`, `Meter`, `Label`.
- `src/components/inputs.tsx`: slider, stepper, 1–5 scale, choice list (with haptic ticks).
- `src/components/report.tsx`: radar chart, live subject file, share card, mute button, bigback badge.

## Notes

- **Reduce Motion:** if it's on in the phone's settings, the reveal skips straight to the result. Anyone can also tap to skip.
- **Sound:** the unlock click can be muted with the speaker button; the choice is remembered. On iPhone it follows the silent switch.
- **Data:** in this version nothing leaves the phone. Past scans are stored on the device only. Saving research data to a database comes in a later step.
- **Save to Photos** may not work inside Expo Go on some Android phones. **Share** → "Save Image" always works.

## Checks

```bash
npx tsc --noEmit   # typecheck
npx expo lint      # lint
```

## Web link (GitHub Pages)

Every push to `main` rebuilds the web version and publishes it to the `gh-pages` branch.
Open it at https://eliepark769-design.github.io/version-3---lock-in-app-/

One-time setup: in the repo's **Settings → Pages**, set **Source** to "Deploy from a branch", branch `gh-pages`, folder `/ (root)`.
The web version has no haptics, and sharing or saving images may not work in every browser.

## Screen time

Screen time is typed in from Settings → Screen Time (iPhone) or Digital Wellbeing (Android).
Reading it automatically isn't possible in Expo Go: on iPhone, Apple's Screen Time API only lets an app show usage inside its own locked view, never read the numbers; on Android it needs a custom native module and a development build.
