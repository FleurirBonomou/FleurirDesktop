import { useEffect } from 'react'
import { Trash2 } from 'lucide-react'

/**
 * Boîte de dialogue de confirmation de suppression (portée du mobile sur
 * desktop). Contrôlée par le parent :
 * - `visible` ouvre/ferme ;
 * - `onCancel` referme sans rien faire ;
 * - `onConfirm` exécute la suppression ;
 * - `questionLabel` donne le contexte pour une question ;
 * - `imageUrl` / `imageLabel` affichent un aperçu pour une image (ou une
 *   question qui contient une image).
 *
 * Action destructrice en rouge (« error »), comme sur le mobile.
 */
function DeleteConfirmModal({
  visible,
  questionLabel = '',
  imageUrl,
  imageLabel,
  title,
  hint,
  onCancel,
  onConfirm
}: {
  visible: boolean
  /** Le texte (début) de la question à supprimer, pour contexte. */
  questionLabel?: string
  /** Aperçu optionnel (image de la question ou image à supprimer). */
  imageUrl?: string
  /** Libellé de l'aperçu image. */
  imageLabel?: string
  /** Titre et aide : sinon déduits de la présence d'une image. */
  title?: string
  hint?: string
  onCancel: () => void
  onConfirm: () => void
}): React.JSX.Element | null {
  // La touche Échap annule (referme sans supprimer) quand le dialog est ouvert.
  useEffect(() => {
    if (!visible) return
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [visible, onCancel])

  if (!visible) return null

  const isImage = Boolean(imageUrl)
  const resolvedTitle =
    title ?? (isImage ? 'Supprimer l’image ?' : 'Supprimer la question ?')
  const resolvedHint =
    hint ??
    (isImage
      ? 'Elle sera retirée des questions qui l’utilisent.'
      : 'Elle sera retirée de la révision après synchronisation.')

  return (
    <div className="delete-overlay" onClick={onCancel}>
      <div className="delete-dialog" onClick={(event) => event.stopPropagation()} role="dialog">
        <div className="delete-dialog-icon">
          <Trash2 size={22} />
        </div>
        <h2 className="delete-dialog-title">{resolvedTitle}</h2>

        {isImage ? (
          <div className="delete-dialog-image-wrap">
            <img
              className="delete-dialog-image"
              src={imageUrl}
              alt={imageLabel ?? ''}
            />
            {imageLabel && <p className="delete-dialog-image-label">{imageLabel}</p>}
          </div>
        ) : (
          <p className="delete-dialog-question">{questionLabel}</p>
        )}

        <p className="delete-dialog-hint">{resolvedHint}</p>

        <div className="delete-dialog-actions">
          <button className="btn btn--filled delete-cancel" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn btn--danger delete-confirm" onClick={onConfirm}>
            Supprimer
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
