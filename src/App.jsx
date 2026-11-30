import { useCallback, useEffect, useRef, useState } from 'react'
import { useFaceLandmarker } from './hooks/useFaceLandmarker'
import { toDetection, updateTracks } from './lib/tracker'
import { drawOverlay } from './lib/drawOverlay'
import StatusBadge from './components/StatusBadge'
import ExpressionBar from './components/ExpressionBar'
import EventLog from './components/EventLog'
import EffectsPanel from './components/EffectsPanel'
import { useEffectSettings } from './hooks/useEffectSettings'
import { EFFECTS } from './lib/effects'

const EMPTY_STATS = { faces: 0, fps: 0, latency: 0 }
const EMPTY_EXPR = { smile: 0, blink: 0, mouth: 0, brow: 0 }

function readExpressions(blendshapes) {
  if (!blendshapes) return EMPTY_EXPR
  const m = {}
  for (const c of blendshapes.categories) m[c.categoryName] = c.score
  return {
    smile: ((m.mouthSmileLeft ?? 0) + (m.mouthSmileRight ?? 0)) / 2,
    blink: ((m.eyeBlinkLeft ?? 0) + (m.eyeBlinkRight ?? 0)) / 2,
    mouth: m.jawOpen ?? 0,
    brow: m.browInnerUp ?? 0,
  }
}

export default function App() {
  const { landmarker, loading, error: modelError } = useFaceLandmarker()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const tracksRef = useRef([])
  const rafRef = useRef(0)

  const [running, setRunning] = useState(false)
  const [camError, setCamError] = useState(null)
  const [stats, setStats] = useState(EMPTY_STATS)
  const [expr, setExpr] = useState(EMPTY_EXPR)
  const [events, setEvents] = useState([])
  const fxSettings = useEffectSettings()
  const { targetsRef: fxTargetsRef, master: fxMaster, activeCount: fxActive, toggleMaster } = fxSettings

  const pushEvent = useCallback((type, text) => {
    setEvents((prev) =>
      [{ id: crypto.randomUUID(), type, text, time: new Date() }, ...prev].slice(0, 6),
    )
  }, [])

  const startCamera = async () => {
    setCamError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setRunning(true)
      pushEvent('info', 'Kamera yoqildi')
    } catch (e) {
      setCamError(
        e?.name === 'NotAllowedError'
          ? 'Kameraga ruxsat berilmadi. Brauzer sozlamalaridan ruxsat bering.'
          : `Kamerani ochib bo‘lmadi: ${e?.message || e}`,
      )
    }
  }

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    tracksRef.current = []
    const c = canvasRef.current
    c?.getContext('2d').clearRect(0, 0, c.width, c.height)
    setRunning(false)
    setStats(EMPTY_STATS)
    setExpr(EMPTY_EXPR)
  }, [])

  // detection + render loop
  useEffect(() => {
    if (!running || !landmarker) return
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    let lastVideoTime = -1
    let frames = 0
    let fpsWindowStart = performance.now()
    let fps = 0
    let latency = 0
    let lastUi = 0
    let knownIds = new Set()
    // per-effect opacity, eased toward the on/off target so toggles fade smoothly
    const fx = Object.fromEntries(EFFECTS.map((e) => [e.id, fxTargetsRef.current[e.id] ? 1 : 0]))

    const loop = () => {
      const now = performance.now()
      if (video.videoWidth && canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
      }
      const w = canvas.width
      const h = canvas.height

      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime
        const t0 = performance.now()
        const result = landmarker.detectForVideo(video, t0)
        latency = performance.now() - t0
        frames++

        const detections = (result.faceLandmarks ?? []).map((lm, i) => ({
          ...toDetection(lm, w, h),
          blendshapes: result.faceBlendshapes?.[i],
        }))
        tracksRef.current = updateTracks(tracksRef.current, detections, now)

        // events for faces appearing / disappearing
        const activeIds = new Set(tracksRef.current.filter((t) => !t.lost).map((t) => t.id))
        for (const id of activeIds) if (!knownIds.has(id)) pushEvent('found', `Yuz #${id} aniqlandi`)
        for (const id of knownIds) if (!activeIds.has(id)) pushEvent('lost', `Yuz #${id} yo‘qoldi`)
        knownIds = activeIds
      }

      if (now - fpsWindowStart >= 1000) {
        fps = (frames * 1000) / (now - fpsWindowStart)
        frames = 0
        fpsWindowStart = now
      }

      for (const id in fx) fx[id] += ((fxTargetsRef.current[id] ? 1 : 0) - fx[id]) * 0.15
      drawOverlay(ctx, w, h, tracksRef.current, now, fx)

      // throttle React updates
      if (now - lastUi > 120) {
        lastUi = now
        const active = tracksRef.current.filter((t) => !t.lost)
        setStats({ faces: active.length, fps: Math.round(fps), latency: Math.round(latency) })
        setExpr(readExpressions(active[0]?.blendshapes))
      }

      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [running, landmarker, pushEvent, fxTargetsRef])

  useEffect(() => () => stopCamera(), [stopCamera])

  const status = modelError
    ? 'error'
    : loading
      ? 'loading'
      : !running
        ? 'idle'
        : stats.faces > 0
          ? 'detected'
          : 'searching'

  const detected = status === 'detected'

  return (
    <div className="grid-bg min-h-full">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* header */}
        <header className="flex animate-fade-up flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative grid size-11 place-items-center">
              <span className="absolute inset-0 animate-spin-slow rounded-full border-2 border-dashed border-neon/60" />
              <span className="size-3 rounded-full bg-neon shadow-[0_0_16px_#22d3ee]" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-[0.25em] text-white sm:text-2xl">
                FACE<span className="text-neon">·</span>SCANNER
              </h1>
              <p className="text-xs text-slate-400">Real vaqtda yuzni aniqlash · MediaPipe</p>
            </div>
          </div>
          <StatusBadge status={status} faces={stats.faces} />
        </header>

        <main className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* camera */}
          <section
            className={`relative aspect-video w-full overflow-hidden rounded-2xl border bg-black/60 transition-colors duration-500 ${
              detected ? 'animate-glow border-emerald-400/60' : 'border-neon/20'
            }`}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
            />
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full object-cover" />

            {/* HUD frame corners */}
            <div className="pointer-events-none absolute inset-3">
              {['top-0 left-0 border-t-2 border-l-2', 'top-0 right-0 border-t-2 border-r-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-r-2 border-b-2'].map(
                (c) => (
                  <span key={c} className={`absolute size-6 border-neon/70 ${c}`} />
                ),
              )}
            </div>

            {running && (
              <>
                <div className="absolute top-5 left-5 flex items-center gap-2 rounded-md bg-black/50 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
                  </span>
                  LIVE
                </div>
                <div className="absolute top-5 right-5 rounded-md bg-black/50 px-2.5 py-1 text-xs text-neon backdrop-blur">
                  {stats.fps} FPS · {stats.latency}ms
                </div>
                <button
                  type="button"
                  onClick={toggleMaster}
                  className={`absolute bottom-5 left-5 flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold backdrop-blur transition ${
                    fxMaster
                      ? 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-200'
                      : 'border-white/15 bg-black/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                    {[3, 8, 13].flatMap((x) =>
                      [3, 8, 13].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" />),
                    )}
                  </svg>
                  EFFEKTLAR: {fxMaster ? `YONIQ · ${fxActive}/${EFFECTS.length}` : 'O‘CHIQ'}
                </button>
              </>
            )}

            {/* start screen */}
            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 p-6 text-center">
                <div className="relative grid size-28 place-items-center">
                  <span className="absolute inset-0 animate-ping rounded-full border border-neon/40" />
                  <span className="absolute inset-2 animate-spin-slow rounded-full border-2 border-dashed border-neon/50" />
                  <svg viewBox="0 0 24 24" className="size-12 text-neon" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
                    <circle cx="9" cy="10" r="0.8" fill="currentColor" />
                    <circle cx="15" cy="10" r="0.8" fill="currentColor" />
                    <path d="M9 15c1.5 1.2 4.5 1.2 6 0" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h2 className="text-lg font-semibold text-white">Kamerani yoqing</h2>
                  <p className="max-w-sm text-sm text-slate-400">
                    Yuzingiz kamerada ko‘rinishi bilan tizim uni avtomatik aniqlaydi va animatsiya bilan belgilaydi.
                  </p>
                </div>
                {(camError || modelError) && (
                  <p className="max-w-md rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-300">
                    {camError || `Model yuklanmadi: ${modelError}`}
                  </p>
                )}
                <button
                  onClick={startCamera}
                  disabled={loading || !!modelError}
                  className="group relative overflow-hidden rounded-xl border border-neon/60 bg-neon/10 px-8 py-3 font-semibold tracking-widest text-neon transition hover:bg-neon hover:text-slate-950 hover:shadow-[0_0_32px_#22d3ee] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-neon/10 disabled:hover:text-neon disabled:hover:shadow-none"
                >
                  {loading ? 'MODEL YUKLANMOQDA…' : 'SKANERLASHNI BOSHLASH'}
                </button>
              </div>
            )}
          </section>

          {/* side panel */}
          <aside className="flex flex-col gap-4">
            <div className="grid animate-fade-up grid-cols-3 gap-3 [animation-delay:100ms]">
              <Stat label="Yuzlar" value={stats.faces} highlight={detected} pop />
              <Stat label="FPS" value={stats.fps} />
              <Stat label="ms" value={stats.latency} />
            </div>

            <div className="animate-fade-up rounded-2xl border border-white/10 bg-white/3 p-4 backdrop-blur [animation-delay:200ms]">
              <h3 className="mb-4 text-xs font-semibold tracking-[0.2em] text-slate-400">IFODALAR</h3>
              <div className="space-y-4">
                <ExpressionBar label="Tabassum" emoji="😊" value={expr.smile} color="from-emerald-400 to-teal-300" />
                <ExpressionBar label="Ko‘z yumish" emoji="😌" value={expr.blink} color="from-sky-400 to-cyan-300" />
                <ExpressionBar label="Og‘iz ochish" emoji="😮" value={expr.mouth} color="from-fuchsia-500 to-pink-400" />
                <ExpressionBar label="Qosh ko‘tarish" emoji="🤨" value={expr.brow} color="from-amber-400 to-orange-300" />
              </div>
            </div>

            <EffectsPanel {...fxSettings} />

            <EventLog events={events} />

            {running && (
              <button
                onClick={() => {
                  stopCamera()
                  pushEvent('info', 'Kamera o‘chirildi')
                }}
                className="rounded-xl border border-red-500/50 bg-red-500/10 py-3 text-sm font-semibold tracking-widest text-red-300 transition hover:bg-red-500 hover:text-white"
              >
                TO‘XTATISH
              </button>
            )}
          </aside>
        </main>
      </div>
    </div>
  )
}

function Stat({ label, value, highlight, pop }) {
  return (
    <div
      className={`rounded-xl border p-3 text-center transition-all duration-300 ${
        highlight ? 'scale-105 border-emerald-400/60 bg-emerald-400/10' : 'border-white/10 bg-white/3'
      }`}
    >
      <div
        key={pop ? value : undefined}
        className={`${pop ? 'animate-fade-up ' : ''}text-2xl font-extrabold tabular-nums ${highlight ? 'text-emerald-300' : 'text-white'}`}
      >
        {value}
      </div>
      <div className="text-[10px] tracking-widest text-slate-400 uppercase">{label}</div>
    </div>
  )
}
