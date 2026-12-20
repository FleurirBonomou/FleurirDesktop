import { useEffect, useRef, useState } from 'react'
import ImagePicker from '../ImagePicker'
import type { QuestionImage } from '../../../../shared/types'

type PendingImage = { url: string; name: string; path?: string; file: File }

const MAX_DIM = 1600
const WEBP_QUALITY = 0.74

async function normalizeImage(file: File): Promise<File> {
  // Convertit png/jpeg/webp/svg(/pdf si supporté par le moteur) en WebP léger.
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Image non lisible'))
      el.src = objectUrl
    })

    const srcW = img.naturalWidth || img.width
    const srcH = img.naturalHeight || img.height
    if (!srcW || !srcH) throw new Error('Image invalide')

    const scale = Math.min(1, MAX_DIM / Math.max(srcW, srcH))
    const width = Math.max(1, Math.round(srcW * scale))
    const height = Math.max(1, Math.round(srcH * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas indisponible')
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY)
    )
    if (!blob) throw new Error('Conversion WebP impossible')

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image'
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function ChooseImageModal({
  visible,
  onCancel,
  onSelect
}: {
  visible: boolean
  onCancel: () => void
  onSelect?: (image: QuestionImage) => void
}): React.JSX.Element | null {
  const [closing, setClosing] = useState(false)
  const [prevVisible, setPrevVisible] = useState(visible)
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Reset local state when the dialog opens.
  if (visible !== prevVisible) {
    setPrevVisible(visible)
    if (visible) setClosing(false)
  }

  // Close on Escape (only when not already closing).
  useEffect(() => {
    if (!visible || closing) return
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, closing, onCancel])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    try {
      const normalized = await normalizeImage(file)
      const localUrl = URL.createObjectURL(normalized)
      setPendingImage((prev) => {
        if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url)
        return {
          url: localUrl,
          name: file.name,
          path: (file as File & { path?: string }).path,
          file: normalized
        }
      })
    } catch (error) {
      console.error('Image normalization failed', error)
      window.alert(
        "Impossible de convertir cette image. Formats supportés : png, jpeg, webp, svg (pdf selon le support système)."
      )
    }
  }

  if (!visible) return null

  return (
    <div className="edit-overlay" onClick={closing ? undefined : onCancel}>
      <div
        className={`edit-dialog radial-bg ${closing ? 'closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        <input
          ref={fileRef}
          type="file"
          hidden
          accept=".png,.jpeg,.jpg,.webp,.svg,.pdf,image/png,image/jpeg,image/webp,image/svg+xml,application/pdf"
          onChange={(e) => {
            void handleFileChange(e)
          }}
        />
        <ImagePicker
          onSelect={onSelect}
          onImport={() => fileRef.current?.click()}
          pendingImage={pendingImage}
          onCancelPending={() => {
            setPendingImage((prev) => {
              if (prev?.url.startsWith('blob:')) URL.revokeObjectURL(prev.url)
              return null
            })
          }}
        />
      </div>
    </div>
  )
}

export default ChooseImageModal
