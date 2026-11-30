import { EFFECTS } from '../lib/effects'

export default function EffectsPanel({ effects, master, activeCount, toggle, setAll, toggleMaster }) {
  return (
    <div className="animate-fade-up rounded-2xl border border-white/10 bg-white/3 p-4 backdrop-blur [animation-delay:250ms]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold tracking-[0.2em] text-slate-400">
          EFFEKTLAR <span className="text-slate-500 tabular-nums">{activeCount}/{EFFECTS.length}</span>
        </h3>
        <Switch checked={master} onChange={toggleMaster} label="Barcha effektlar (E)" />
      </div>

      <div
        className={`grid grid-cols-2 gap-2 transition-opacity duration-300 ${master ? 'opacity-100' : 'opacity-40'}`}
      >
        {EFFECTS.map((fx) => {
          const on = master && effects[fx.id]
          return (
            <button
              key={fx.id}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => toggle(fx.id)}
              title={`${fx.hint} · tugma: ${fx.key}`}
              className={`group relative flex items-center gap-2 overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs transition-all duration-200 active:scale-95 ${
                on
                  ? 'border-fuchsia-400/50 bg-fuchsia-500/10 text-white shadow-[inset_0_0_12px_rgb(244_114_208/0.15)]'
                  : 'border-white/10 bg-white/2 text-slate-500 hover:border-white/20 hover:text-slate-300'
              }`}
            >
              <span
                className={`size-2 shrink-0 rounded-full transition-all duration-300 ${
                  on ? 'scale-100 bg-fuchsia-300 shadow-[0_0_8px_#f472d0]' : 'scale-75 bg-slate-600'
                }`}
              />
              <span className="min-w-0 flex-1 truncate">{fx.label}</span>
              <kbd className="rounded border border-white/10 px-1 text-[10px] text-slate-500">{fx.key}</kbd>
            </button>
          )
        })}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-semibold tracking-wide">
        <button
          type="button"
          onClick={() => setAll(true)}
          className="rounded-lg border border-white/10 py-1.5 text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
        >
          HAMMASINI YOQISH
        </button>
        <button
          type="button"
          onClick={() => setAll(false)}
          className="rounded-lg border border-white/10 py-1.5 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-300"
        >
          HAMMASINI O‘CHIRISH
        </button>
      </div>
    </div>
  )
}

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-300 ${
        checked ? 'border-fuchsia-400/70 bg-fuchsia-500/30 shadow-[0_0_14px_#f472d0]' : 'border-white/15 bg-white/5'
      }`}
    >
      <span
        className={`absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.2,0.9,0.3,1.3)] ${
          checked ? 'left-5.5 bg-fuchsia-300' : 'left-0.75 bg-slate-400'
        }`}
      />
    </button>
  )
}
