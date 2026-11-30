import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_EFFECTS, EFFECTS } from '../lib/effects'

const STORAGE_KEY = 'faceScanner.effects'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved) {
      return { effects: { ...DEFAULT_EFFECTS, ...saved.effects }, master: saved.master !== false }
    }
    // migrate the old single "points mode" setting
    const oldPoints = localStorage.getItem('showPoints')
    if (oldPoints !== null) {
      return { effects: { ...DEFAULT_EFFECTS, points: oldPoints !== '0' }, master: true }
    }
  } catch {
    /* storage unavailable or corrupt */
  }
  return { effects: DEFAULT_EFFECTS, master: true }
}

const resolve = (effects, master) =>
  Object.fromEntries(EFFECTS.map((e) => [e.id, master && effects[e.id]]))

/**
 * Per-effect on/off switches plus a master switch. Choices are remembered in
 * localStorage. `targetsRef` holds the effective on/off map for the render loop.
 * Shortcuts: 0–9 toggle single effects, P = points, E = master switch.
 */
export function useEffectSettings() {
  const [state, setState] = useState(load)
  const { effects, master } = state
  const targetsRef = useRef(resolve(effects, master))

  useEffect(() => {
    targetsRef.current = resolve(effects, master)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ effects, master }))
    } catch {
      /* storage unavailable */
    }
  }, [effects, master])

  const toggle = useCallback(
    (id) =>
      setState((s) => ({
        // clicking an effect while the master switch is off turns just that one on
        master: true,
        effects: { ...s.effects, [id]: s.master ? !s.effects[id] : true },
      })),
    [],
  )
  const setAll = useCallback(
    (on) => setState({ master: true, effects: Object.fromEntries(EFFECTS.map((e) => [e.id, on])) }),
    [],
  )
  const toggleMaster = useCallback(() => setState((s) => ({ ...s, master: !s.master })), [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.target instanceof HTMLElement && e.target.matches('input, textarea, [contenteditable]')) return
      const k = e.key.toLowerCase()
      if (k === 'e') return toggleMaster()
      if (k === 'p') return toggle('points')
      const fx = EFFECTS.find((x) => x.key === k)
      if (fx) toggle(fx.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, toggleMaster])

  const activeCount = master ? EFFECTS.filter((e) => effects[e.id]).length : 0

  return { effects, master, activeCount, toggle, setAll, toggleMaster, targetsRef }
}
