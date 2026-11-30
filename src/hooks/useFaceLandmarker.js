import { useEffect, useState } from 'react'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'

const BASE = `${import.meta.env.BASE_URL}mediapipe`

/** Loads the MediaPipe FaceLandmarker model (GPU first, CPU fallback). */
export function useFaceLandmarker() {
  const [landmarker, setLandmarker] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    let instance = null

    ;(async () => {
      try {
        const fileset = await FilesetResolver.forVisionTasks(BASE)
        const options = (delegate) => ({
          baseOptions: { modelAssetPath: `${BASE}/face_landmarker.task`, delegate },
          runningMode: 'VIDEO',
          numFaces: 4,
          outputFaceBlendshapes: true,
          minFaceDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })
        try {
          instance = await FaceLandmarker.createFromOptions(fileset, options('GPU'))
        } catch {
          instance = await FaceLandmarker.createFromOptions(fileset, options('CPU'))
        }
        if (cancelled) {
          instance.close()
          return
        }
        setLandmarker(instance)
      } catch (e) {
        if (!cancelled) setError(e?.message || String(e))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      instance?.close()
    }
  }, [])

  return { landmarker, loading, error }
}
