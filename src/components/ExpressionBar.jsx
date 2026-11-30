export default function ExpressionBar({ label, emoji, value, color }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const active = pct > 45

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 text-slate-300">
          <span className={`text-base transition-transform duration-300 ${active ? 'scale-125' : 'scale-100 grayscale'}`}>
            {emoji}
          </span>
          {label}
        </span>
        <span className={`tabular-nums ${active ? 'text-white' : 'text-slate-500'}`}>{pct}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-200 ease-out ${color} ${
            active ? 'shadow-[0_0_12px_currentColor]' : ''
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
