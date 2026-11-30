// Every visual effect drawn on top of the camera that the user can toggle.
// `key` is the keyboard shortcut.
export const EFFECTS = [
  { id: 'mesh', label: 'Yuz to‘ri', hint: 'Uchburchakli mesh to‘r', key: '1' },
  { id: 'points', label: 'Nuqtalar', hint: '478 ta nuqta (P tugmasi ham)', key: '2' },
  { id: 'outline', label: 'Kontur', hint: 'Yuzning yonuvchi chegarasi', key: '3' },
  { id: 'features', label: 'Ko‘z · lab', hint: 'Ko‘z, qosh, lab va qorachiq', key: '4' },
  { id: 'brackets', label: 'Ramka', hint: 'Uchib keluvchi burchak ramka', key: '5' },
  { id: 'ring', label: 'Halqa', hint: 'Yuz atrofida aylanuvchi halqa', key: '6' },
  { id: 'scan', label: 'Skaner', hint: 'Ramka ichidagi skaner chizig‘i', key: '7' },
  { id: 'label', label: 'Yorliq', hint: 'FACE #01 yozuvi va foiz', key: '8' },
  { id: 'flash', label: 'Chaqnash', hint: 'Aniqlangan zahoti yashil chaqnash', key: '9' },
  { id: 'search', label: 'Qidiruv', hint: 'Yuz yo‘q paytdagi skaner animatsiyasi', key: '0' },
]

export const DEFAULT_EFFECTS = Object.fromEntries(EFFECTS.map((e) => [e.id, true]))
