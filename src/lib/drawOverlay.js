import { FaceLandmarker } from '@mediapipe/tasks-vision'
import { LOST_TTL } from './tracker'

const TESS = FaceLandmarker.FACE_LANDMARKS_TESSELATION
const OVAL = FaceLandmarker.FACE_LANDMARKS_FACE_OVAL
const FEATURES = [
  ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
  ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
  ...FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW,
  ...FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW,
  ...FaceLandmarker.FACE_LANDMARKS_LIPS,
]
const IRISES = [
  ...FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS,
  ...FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS,
]

const CYAN = '34, 211, 238'
const PINK = '244, 114, 208'
const GREEN = '52, 211, 153'
const LOCK_MS = 900

const clamp01 = (v) => Math.min(1, Math.max(0, v))
const easeOutBack = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)

function strokeConnections(ctx, points, conns, limit = conns.length) {
  ctx.beginPath()
  for (let i = 0; i < limit; i++) {
    const a = points[conns[i].start]
    const b = points[conns[i].end]
    if (!a || !b) continue
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
  }
  ctx.stroke()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Idle state: full-frame scanning sweep + pulsing reticle. */
function drawSearching(ctx, w, h, now, s) {
  const t = (now % 2600) / 2600
  const y = (0.5 - 0.5 * Math.cos(t * Math.PI * 2)) * h

  // sweep line with glowing trail
  const grad = ctx.createLinearGradient(0, y - 120 * s, 0, y + 4)
  grad.addColorStop(0, `rgba(${CYAN},0)`)
  grad.addColorStop(1, `rgba(${CYAN},0.18)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, y - 120 * s, w, 120 * s)
  ctx.strokeStyle = `rgba(${CYAN},0.9)`
  ctx.lineWidth = 2 * s
  ctx.shadowColor = `rgba(${CYAN},1)`
  ctx.shadowBlur = 16 * s
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(w, y)
  ctx.stroke()
  ctx.shadowBlur = 0

  // pulsing center reticle
  const cx = w / 2
  const cy = h / 2
  const pulse = 0.5 + 0.5 * Math.sin(now / 300)
  const r = Math.min(w, h) * (0.28 + pulse * 0.02)
  ctx.strokeStyle = `rgba(${CYAN},${0.25 + pulse * 0.35})`
  ctx.lineWidth = 2 * s
  ctx.setLineDash([14 * s, 10 * s])
  ctx.lineDashOffset = -now / 40
  ctx.beginPath()
  ctx.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])

  // rotating arcs
  ctx.lineWidth = 3 * s
  ctx.strokeStyle = `rgba(${CYAN},0.7)`
  for (let i = 0; i < 3; i++) {
    const a = now / 700 + (i * Math.PI * 2) / 3
    ctx.beginPath()
    ctx.arc(cx, cy, r * 1.12, a, a + 0.5)
    ctx.stroke()
  }
}

function drawCorners(ctx, x, y, w, h, len, color, lw) {
  ctx.strokeStyle = color
  ctx.lineWidth = lw
  ctx.lineCap = 'round'
  ctx.beginPath()
  // TL
  ctx.moveTo(x, y + len)
  ctx.lineTo(x, y)
  ctx.lineTo(x + len, y)
  // TR
  ctx.moveTo(x + w - len, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + len)
  // BR
  ctx.moveTo(x + w, y + h - len)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x + w - len, y + h)
  // BL
  ctx.moveTo(x + len, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + h - len)
  ctx.stroke()
  ctx.lineCap = 'butt'
}

/**
 * Draws every facial landmark as a dot. Points appear in a scattered order
 * while the face is locking on, and a light wave travels down the face
 * making the dots it passes swell and glow pink.
 */
function drawPoints(ctx, points, box, now, s, lock, alpha) {
  const n = points.length
  const reveal = easeOutCubic(lock)
  const waveY = box.y + ((now % 1800) / 1800) * (box.h + 80 * s) - 40 * s
  const baseR = Math.max(1.2, Math.min(box.w, box.h) / 180) * s
  const base = new Path2D()
  const lit = new Path2D()
  const halo = new Path2D()

  for (let i = 0; i < n; i++) {
    if (((i * 137) % n) / n > reveal) continue // scattered reveal
    const p = points[i]
    const d = (p.y - waveY) / (22 * s)
    const glow = Math.exp(-d * d)
    if (glow > 0.3) {
      const r = baseR * (1 + glow * 1.4)
      lit.moveTo(p.x + r, p.y)
      lit.arc(p.x, p.y, r, 0, Math.PI * 2)
      halo.moveTo(p.x + r * 2.6, p.y)
      halo.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2)
    } else {
      base.moveTo(p.x + baseR, p.y)
      base.arc(p.x, p.y, baseR, 0, Math.PI * 2)
    }
  }

  ctx.save()
  ctx.globalAlpha *= alpha
  // gentle twinkle on the base dots
  ctx.fillStyle = `rgba(${CYAN},${0.65 + 0.2 * Math.sin(now / 250)})`
  ctx.fill(base)
  ctx.fillStyle = `rgba(${PINK},0.18)`
  ctx.fill(halo)
  ctx.fillStyle = `rgba(${PINK},1)`
  ctx.shadowColor = `rgba(${PINK},1)`
  ctx.shadowBlur = 8 * s
  ctx.fill(lit)
  ctx.restore()
}

/** Runs `fn` with globalAlpha scaled by `a`; skips fully hidden layers. */
function layer(ctx, a, fn) {
  if (!(a > 0.01)) return
  ctx.save()
  ctx.globalAlpha *= a
  fn()
  ctx.restore()
}

function drawFace(ctx, track, now, s, fx) {
  const age = now - track.born
  const lock = clamp01(age / LOCK_MS)
  const locked = lock >= 1
  const fade = track.lost ? clamp01(1 - (now - track.lastSeen) / LOST_TTL) : 1
  if (fade <= 0) return

  ctx.save()
  ctx.globalAlpha = fade * (0.35 + 0.65 * easeOutCubic(clamp01(age / 300)))

  const { points, box } = track
  const pad = Math.max(box.w, box.h) * 0.18
  const bx = box.x - pad
  const by = box.y - pad * 1.3
  const bw = box.w + pad * 2
  const bh = box.h + pad * 2.3
  const cx = bx + bw / 2
  const cy = by + bh / 2
  const mainColor = locked ? GREEN : CYAN

  // 1) mesh reveal: tesselation draws itself in while locking
  layer(ctx, fx.mesh, () => {
    ctx.strokeStyle = `rgba(${CYAN},0.16)`
    ctx.lineWidth = 1 * s
    strokeConnections(ctx, points, TESS, Math.floor(TESS.length * easeOutCubic(lock)))
  })

  // 2) landmark points
  layer(ctx, fx.points, () => drawPoints(ctx, points, box, now, s, lock, 1))

  // 3) glowing face outline
  layer(ctx, fx.outline, () => {
    ctx.shadowColor = `rgba(${mainColor},1)`
    ctx.shadowBlur = 12 * s
    ctx.strokeStyle = `rgba(${mainColor},0.85)`
    ctx.lineWidth = 2 * s
    strokeConnections(ctx, points, OVAL)
  })

  // 4) eyes, brows, lips, irises
  layer(ctx, fx.features, () => {
    ctx.shadowBlur = 12 * s
    ctx.shadowColor = `rgba(${PINK},1)`
    ctx.strokeStyle = `rgba(${PINK},0.8)`
    ctx.lineWidth = 1.5 * s
    strokeConnections(ctx, points, FEATURES)
    ctx.strokeStyle = `rgba(255,255,255,0.9)`
    strokeConnections(ctx, points, IRISES)
  })

  // 5) lock-on brackets: fly in from a larger size with overshoot
  layer(ctx, fx.brackets, () => {
    const k = 1 + (1 - easeOutBack(lock)) * 0.6
    const kw = bw * k
    const kh = bh * k
    ctx.shadowColor = `rgba(${mainColor},1)`
    ctx.shadowBlur = 10 * s
    drawCorners(ctx, cx - kw / 2, cy - kh / 2, kw, kh, Math.min(kw, kh) * 0.18, `rgba(${mainColor},0.95)`, 3.5 * s)
    ctx.shadowBlur = 0
    ctx.strokeStyle = `rgba(${mainColor},0.18)`
    ctx.lineWidth = 1 * s
    ctx.strokeRect(bx, by, bw, bh)
  })

  // 6) rotating dashed ring + ticks
  layer(ctx, fx.ring, () => {
    const R = Math.max(bw, bh) * 0.56
    ctx.strokeStyle = `rgba(${mainColor},0.35)`
    ctx.lineWidth = 1.5 * s
    ctx.setLineDash([4 * s, 12 * s])
    ctx.lineDashOffset = now / 25
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = `rgba(${mainColor},0.8)`
    ctx.lineWidth = 3 * s
    for (let i = 0; i < 4; i++) {
      const a = -now / 900 + (i * Math.PI) / 2
      ctx.beginPath()
      ctx.arc(cx, cy, R + 6 * s, a, a + 0.35)
      ctx.stroke()
    }
  })

  // 7) scan line bouncing inside the box
  layer(ctx, fx.scan, () => {
    const sy = by + ((Math.sin(now / 420) + 1) / 2) * bh
    const sg = ctx.createLinearGradient(bx, 0, bx + bw, 0)
    sg.addColorStop(0, `rgba(${mainColor},0)`)
    sg.addColorStop(0.5, `rgba(${mainColor},0.9)`)
    sg.addColorStop(1, `rgba(${mainColor},0)`)
    ctx.strokeStyle = sg
    ctx.lineWidth = 2 * s
    ctx.beginPath()
    ctx.moveTo(bx, sy)
    ctx.lineTo(bx + bw, sy)
    ctx.stroke()
  })

  // 8) label tag + progress bar while locking
  layer(ctx, fx.label, () => {
    const pct = Math.round(easeOutCubic(lock) * 100)
    const label = locked
      ? `FACE #${String(track.id).padStart(2, '0')}  ·  ANIQLANDI`
      : `SKANERLASH  ${pct}%`
    ctx.font = `600 ${14 * s}px "JetBrains Mono", monospace`
    const tw = ctx.measureText(label).width
    const lh = 26 * s
    const lx = bx
    const ly = by - lh - 10 * s
    ctx.fillStyle = 'rgba(5,7,13,0.75)'
    roundRect(ctx, lx, ly, tw + 24 * s, lh, 6 * s)
    ctx.fill()
    ctx.strokeStyle = `rgba(${mainColor},0.9)`
    ctx.lineWidth = 1.5 * s
    ctx.stroke()
    ctx.fillStyle = `rgba(${mainColor},1)`
    ctx.textBaseline = 'middle'
    ctx.fillText(label, lx + 12 * s, ly + lh / 2 + 1)
    if (!locked) {
      ctx.fillStyle = `rgba(${CYAN},0.25)`
      ctx.fillRect(lx, ly + lh + 4 * s, bw, 3 * s)
      ctx.fillStyle = `rgba(${CYAN},1)`
      ctx.fillRect(lx, ly + lh + 4 * s, bw * easeOutCubic(lock), 3 * s)
    }
  })

  // 9) locked flash ring
  if (age > LOCK_MS && age < LOCK_MS + 600) {
    layer(ctx, fx.flash, () => {
      const f = (age - LOCK_MS) / 600
      ctx.strokeStyle = `rgba(${GREEN},${1 - f})`
      ctx.lineWidth = 4 * s * (1 - f) + 1
      ctx.beginPath()
      ctx.ellipse(cx, cy, (bw / 2) * (1 + f * 0.5), (bh / 2) * (1 + f * 0.5), 0, 0, Math.PI * 2)
      ctx.stroke()
    })
  }

  ctx.restore()
}

/**
 * @param fx per-effect opacity 0..1 (see EFFECTS in ./effects.js); the caller
 *           eases these toward 0/1 so toggles fade instead of popping.
 */
export function drawOverlay(ctx, w, h, tracks, now, fx) {
  const s = w / 1280
  ctx.clearRect(0, 0, w, h)
  const visible = tracks.filter((t) => !t.lost)
  if (visible.length === 0) layer(ctx, fx.search, () => drawSearching(ctx, w, h, now, s))
  for (const t of tracks) drawFace(ctx, t, now, s, fx)
}
