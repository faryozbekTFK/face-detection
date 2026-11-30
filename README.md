# Face Scanner — kamera orqali real vaqtda yuzni aniqlash

Brauzerda ishlaydigan, kompyuter kamerasidan real vaqtda yuzlarni aniqlab, ularning ustiga "sci-fi" uslubidagi animatsion skaner effektlarini chizadigan veb-ilova. Barcha hisoblashlar foydalanuvchi qurilmasida bajariladi — video hech qayerga yuborilmaydi.

**Texnologiyalar:** React 19 (JSX) · Vite 8 · Tailwind CSS v4 · [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) (`@mediapipe/tasks-vision`) · oxlint

## Imkoniyatlar

- **4 tagacha yuzni** bir vaqtda aniqlash, har bir yuz uchun 478 ta landmark nuqta
- Yuzlarni kadrlar orasida kuzatish (tracking) va koordinatalarni silliqlash — har bir yuz o‘z raqamiga ega (`FACE #01`, `#02`…)
- **Qidiruv rejimi:** yuz yo‘q paytda butun kadr bo‘ylab skaner chizig‘i va pulsatsiyalanuvchi nishon
- **Lock-on animatsiyasi:** yuz topilganda 0→100% foiz, uchib keluvchi burchak ramkalar, o‘z-o‘zidan chiziladigan yuz to‘ri, aylanuvchi halqa va yashil "flash"
- **Ifodalar paneli** (blendshape’lar asosida): tabassum, ko‘z yumish, og‘iz ochish, qosh ko‘tarish
- **Hodisalar logi:** "Kamera yoqildi", "Yuz #N aniqlandi / yo‘qoldi"
- **Statistika:** yuzlar soni, FPS va aniqlash vaqti (ms)
- **Effektlar paneli:** har bir effektni alohida yoqish/o‘chirish, tanlov `localStorage` da saqlanadi
- **Oflayn ishlaydi:** model va WASM fayllari `public/mediapipe/` ichida, CDN talab qilinmaydi
- GPU tezlatish (WebGL), mavjud bo‘lmasa avtomatik CPU ga o‘tadi

## Ishga tushirish

Talab: **Node.js 20+** va kamerali qurilma.

```bash
git clone https://github.com/faryozbekTFK/face-detection.git
cd face-detection
npm install
npm run dev
```

Brauzerda `http://localhost:5173` ni oching, **SKANERLASHNI BOSHLASH** tugmasini bosing va kameraga ruxsat bering.

> Kamera (`getUserMedia`) faqat xavfsiz kontekstda ishlaydi: `localhost` yoki `https://`.

### Skriptlar

| Buyruq            | Vazifasi                                  |
| ----------------- | ----------------------------------------- |
| `npm run dev`     | Ishlab chiqish serveri (hot reload)       |
| `npm run build`   | Production build — `dist/` papkasiga      |
| `npm run preview` | Build natijasini lokal ko‘rish            |
| `npm run lint`    | Kodni `oxlint` bilan tekshirish           |

## Effektlar va klaviatura tugmalari

| Tugma | Effekt     | Tavsif                                   |
| ----- | ---------- | ---------------------------------------- |
| `1`   | Yuz to‘ri  | Uchburchakli mesh to‘r                   |
| `2`   | Nuqtalar   | 478 ta landmark nuqta (`P` tugmasi ham)  |
| `3`   | Kontur     | Yuzning yonuvchi chegarasi               |
| `4`   | Ko‘z · lab | Ko‘z, qosh, lab va qorachiq              |
| `5`   | Ramka      | Uchib keluvchi burchak ramka             |
| `6`   | Halqa      | Yuz atrofida aylanuvchi halqa            |
| `7`   | Skaner     | Ramka ichidagi skaner chizig‘i           |
| `8`   | Yorliq     | `FACE #01` yozuvi va foiz                |
| `9`   | Chaqnash   | Aniqlangan zahoti yashil chaqnash        |
| `0`   | Qidiruv    | Yuz yo‘q paytdagi skaner animatsiyasi    |
| `E`   | —          | Barcha effektlarni yoqish/o‘chirish      |

## Loyiha tuzilmasi

```
├── index.html
├── public/
│   └── mediapipe/                 # face_landmarker.task modeli + WASM fayllari
└── src/
    ├── main.jsx                   # kirish nuqtasi
    ├── App.jsx                    # sahifa, kamera va aniqlash sikli (requestAnimationFrame)
    ├── index.css                  # Tailwind v4 tema va animatsiyalar
    ├── hooks/
    │   ├── useFaceLandmarker.js   # modelni yuklash (GPU → CPU fallback)
    │   └── useEffectSettings.js   # effektlar holati, localStorage, klaviatura tugmalari
    ├── lib/
    │   ├── tracker.js             # yuzlarni kadrlar orasida kuzatish va silliqlash
    │   ├── drawOverlay.js         # canvas’dagi barcha animatsiyalar
    │   └── effects.js             # effektlar ro‘yxati va standart qiymatlari
    └── components/
        ├── StatusBadge.jsx        # holat belgisi
        ├── ExpressionBar.jsx      # ifoda ko‘rsatkichi
        ├── EventLog.jsx           # hodisalar logi
        └── EffectsPanel.jsx       # effektlarni boshqarish paneli
```

## Qanday ishlaydi

1. `useFaceLandmarker` MediaPipe `FaceLandmarker` ni `VIDEO` rejimida yuklaydi (avval GPU, xato bo‘lsa CPU).
2. `App.jsx` kamerani ochadi va har bir kadrda `detectForVideo()` ni chaqiradi.
3. `tracker.js` yangi aniqlangan yuzlarni oldingi kadrdagilar bilan moslashtiradi, ID beradi va harakatni silliqlaydi.
4. `drawOverlay.js` har bir kuzatilayotgan yuz uchun yoqilgan effektlarni `<canvas>` ga chizadi.
5. Blendshape qiymatlaridan ifodalar (tabassum, ko‘z yumish va h.k.) hisoblanadi va panelda ko‘rsatiladi.

## Maxfiylik

Video oqimi faqat brauzer ichida qayta ishlanadi — hech qanday server yoki tashqi xizmatga yuborilmaydi va saqlanmaydi.
