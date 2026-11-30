# Face Scanner — loyiha xaritasi

React 19 (JSX) + Vite 8 + Tailwind CSS v4 + MediaPipe Face Landmarker. Kameradan real vaqtda yuz aniqlash va canvas’da animatsion effektlar.

## Fayllar

- `src/App.jsx` — sahifa, kamera (`startCamera`/`stopCamera`), aniqlash sikli, `readExpressions`
- `src/hooks/useFaceLandmarker.js` — model yuklash (GPU → CPU), `numFaces: 4`
- `src/hooks/useEffectSettings.js` — effektlar holati (`faceScanner.effects` localStorage), tugmalar 0–9, P, E
- `src/lib/effects.js` — `EFFECTS` ro‘yxati, `DEFAULT_EFFECTS`
- `src/lib/tracker.js` — `toDetection`, `updateTracks`
- `src/lib/drawOverlay.js` — canvas chizish
- `src/components/` — StatusBadge, ExpressionBar, EventLog, EffectsPanel
- `public/mediapipe/` — model (`face_landmarker.task`) va WASM fayllari (oflayn)

## Remote

- GitHub: https://github.com/faryozbekTFK/face-detection.git (`main`)

## Oʻzgarishlar jurnali

- **2026-11-30** — README.md to‘liq qayta yozildi (imkoniyatlar, effektlar/tugmalar jadvali, tuzilma, ishlash tartibi); CLAUDE.md yaratildi; git init va GitHub’ga push. Eslatma: WASM fayllar ~14MB — GitHub limitidan past.
