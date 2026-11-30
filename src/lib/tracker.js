// Turns raw per-frame detections into smoothed, persistent "tracks" so the
// overlay animations (lock-on, fade-out, ids) stay stable between frames.

const LOST_TTL = 450 // ms a lost face keeps fading out
const SMOOTH = 0.45 // 0..1, higher = snappier

let nextId = 1

const lerp = (a, b, t) => a + (b - a) * t

/** Converts normalized landmarks into mirrored pixel coords + bounding box. */
export function toDetection(landmarks, w, h) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const points = new Array(landmarks.length)
  for (let i = 0; i < landmarks.length; i++) {
    const x = (1 - landmarks[i].x) * w // mirror to match the selfie view
    const y = landmarks[i].y * h
    points[i] = { x, y }
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  const box = { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
  return { points, box, cx: box.x + box.w / 2, cy: box.y + box.h / 2 }
}

export function updateTracks(tracks, detections, now) {
  const used = new Set()
  const next = []

  for (const det of detections) {
    let best = -1
    let bestD = Infinity
    tracks.forEach((t, i) => {
      if (used.has(i)) return
      const d = Math.hypot(t.cx - det.cx, t.cy - det.cy)
      if (d < bestD) {
        bestD = d
        best = i
      }
    })

    if (best >= 0 && bestD < Math.max(det.box.w, det.box.h)) {
      used.add(best)
      const t = tracks[best]
      t.box = {
        x: lerp(t.box.x, det.box.x, SMOOTH),
        y: lerp(t.box.y, det.box.y, SMOOTH),
        w: lerp(t.box.w, det.box.w, SMOOTH),
        h: lerp(t.box.h, det.box.h, SMOOTH),
      }
      t.points = det.points.map((p, i) =>
        t.points[i] ? { x: lerp(t.points[i].x, p.x, 0.6), y: lerp(t.points[i].y, p.y, 0.6) } : p,
      )
      t.cx = t.box.x + t.box.w / 2
      t.cy = t.box.y + t.box.h / 2
      t.lastSeen = now
      t.lost = false
      t.blendshapes = det.blendshapes
      next.push(t)
    } else {
      next.push({ ...det, id: nextId++, born: now, lastSeen: now, lost: false })
    }
  }

  tracks.forEach((t, i) => {
    if (!used.has(i) && now - t.lastSeen < LOST_TTL) {
      t.lost = true
      next.push(t)
    }
  })

  return next
}

export { LOST_TTL }
