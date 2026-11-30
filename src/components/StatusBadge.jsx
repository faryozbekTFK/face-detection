const STYLES = {
  loading: { dot: 'bg-amber-400', ring: 'border-amber-400/40 text-amber-300', text: 'Model yuklanmoqda…' },
  idle: { dot: 'bg-slate-500', ring: 'border-slate-500/40 text-slate-300', text: 'Kamera o‘chiq' },
  searching: { dot: 'bg-neon', ring: 'border-neon/40 text-neon', text: 'Yuz qidirilmoqda…' },
  detected: { dot: 'bg-emerald-400', ring: 'border-emerald-400/50 text-emerald-300', text: '' },
  error: { dot: 'bg-red-500', ring: 'border-red-500/50 text-red-300', text: 'Xatolik' },
}

export default function StatusBadge({ status, faces }) {
  const s = STYLES[status]
  const text = status === 'detected' ? `${faces} ta yuz aniqlandi` : s.text
  const pulsing = status === 'searching' || status === 'detected' || status === 'loading'

  return (
    <div
      key={status}
      className={`flex animate-slide-in items-center gap-2.5 rounded-full border bg-black/40 px-4 py-2 text-sm font-semibold backdrop-blur ${s.ring}`}
    >
      <span className="relative flex size-2.5">
        {pulsing && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${s.dot}`} />}
        <span className={`relative inline-flex size-2.5 rounded-full ${s.dot}`} />
      </span>
      {text}
    </div>
  )
}
