const DOT = {
  found: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
  lost: 'bg-rose-400 shadow-[0_0_8px_#fb7185]',
  info: 'bg-neon shadow-[0_0_8px_#22d3ee]',
}

export default function EventLog({ events }) {
  return (
    <div className="animate-fade-up rounded-2xl border border-white/10 bg-white/3 p-4 backdrop-blur [animation-delay:300ms]">
      <h3 className="mb-3 text-xs font-semibold tracking-[0.2em] text-slate-400">HODISALAR</h3>
      {events.length === 0 ? (
        <p className="text-xs text-slate-500">Hozircha hodisa yo‘q</p>
      ) : (
        <ul className="space-y-2">
          {events.map((e) => (
            <li
              key={e.id}
              className="flex animate-slide-in items-center justify-between gap-3 rounded-lg bg-white/3 px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-2 text-slate-200">
                <span className={`size-2 rounded-full ${DOT[e.type]}`} />
                {e.text}
              </span>
              <span className="text-slate-500 tabular-nums">
                {e.time.toLocaleTimeString('uz-UZ', { hour12: false })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
