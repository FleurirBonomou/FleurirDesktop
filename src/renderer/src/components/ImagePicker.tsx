/* ---------- Imports ---------- */

import { Check, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ImagesQuery, ImagesSheet, QuestionImage } from '../../../shared/types'
import { getImages, getImageUrl, uploadImage, updateImage, deleteImage } from '@renderer/services/api'
import DeleteConfirmModal from './question/DeleteConfirmModal'

type PendingImage = { url: string; name: string; path?: string; file: File }

function Image({
  src,
  text,
  image,
  onClick,
  onRenamed,
  onDelete
}: {
  src: string
  text: string
  image: QuestionImage
  onClick?: () => void
  onRenamed?: () => void
  onDelete?: (image: QuestionImage) => void
}): React.JSX.Element {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)
  const [renameError, setRenameError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const committingRef = useRef(false)

  useEffect(() => {
    setDraft(text)
  }, [text])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commit = async (): Promise<void> => {
    if (committingRef.current) return
    const value = draft.trim()
    setEditing(false)
    if (!value || value === (image.label ?? image.fileName)) return

    committingRef.current = true
    setRenameError('')
    try {
      await updateImage(image.publicId, value)
      onRenamed?.()
    } catch (error) {
      console.error('Rename failed', error)
      setRenameError('Renommage impossible')
      setDraft(text)
    } finally {
      committingRef.current = false
    }
  }

  return (
    <div
      className="card"
      onClick={() => {
        if (editing) return
        onClick?.()
      }}
      style={{
        padding: 'var(--spacing-1)',
        overflow: 'hidden',
        cursor: 'pointer',
        textAlign: 'left',
        border: 'none',
        width: 'auto',
        margin: 0
      }}
      title={text}
    >
      <div style={{ position: 'relative' }}>
        <img
          src={src}
          alt={text}
          style={{
            width: '100%',
            borderRadius: 'var(--radius-sm)',
            aspectRatio: '1 / 1',
            objectFit: 'cover',
            display: 'block'
          }}
        />
        {(image.usageCount ?? 0) === 0 && (
          <button
            type="button"
            className="btn btn--icon btn--on-image"
            aria-label="Supprimer l'image"
            title="Supprimer l'image"
            onClick={(e) => {
              e.stopPropagation()
              onDelete?.(image)
            }}
            style={{ position: 'absolute', top: 4, right: 4 }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <div
        onClick={(e) => {
          if (editing) return
          e.stopPropagation()
          setRenameError('')
          setEditing(true)
        }}
        style={{
          padding: 'var(--spacing-1)',
          fontSize: 'var(--font-size-sm)',
          cursor: 'text'
        }}
      >
        {editing ? (
          <input
            ref={inputRef}
            className="input"
            type="text"
            value={draft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void commit()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void commit()
              } else if (e.key === 'Escape') {
                setEditing(false)
                setDraft(text)
                setRenameError('')
              }
            }}
            style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--font-size-sm)' }}
          />
        ) : (
          <div style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{text}</div>
        )}
        {renameError && (
          <div
            style={{ color: 'var(--color-danger)', marginTop: 4, fontSize: 'var(--font-size-sm)' }}
          >
            {renameError}
          </div>
        )}
      </div>
    </div>
  )
}

function NewImage({
  image,
  onCancel,
  onValidate
}: {
  image: PendingImage
  onCancel: () => void
  onValidate: (name: string) => void
}): React.JSX.Element {
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  return (
    <div
      className="card"
      style={{
        padding: 'var(--spacing-1)',
        overflow: 'hidden',
        position: 'relative',
        textAlign: 'left',
        width: 'auto',
        margin: 0,
        cursor: 'default'
      }}
      title={image.name}
    >
      <div style={{ position: 'relative' }}>
        <img
          src={image.url}
          alt={image.name}
          style={{
            width: '100%',
            borderRadius: 'var(--radius-sm)',
            aspectRatio: '1 / 1',
            objectFit: 'cover',
            display: 'block'
          }}
        />
        <button
          type="button"
          className="btn btn--icon btn--on-image"
          aria-label="Valider"
          onClick={() => onValidate(text)}
          style={{ position: 'absolute', top: 4, left: 4 }}
        >
          <Check size={14} />
        </button>
        <button
          type="button"
          className="btn btn--icon btn--on-image"
          aria-label="Annuler"
          onClick={onCancel}
          style={{ position: 'absolute', top: 4, right: 4 }}
        >
          <X size={14} />
        </button>
      </div>
      <div style={{ padding: 'var(--spacing-1)' }}>
        <input
          ref={inputRef}
          className="input"
          type="text"
          placeholder="Nom / mots-clés"
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ width: '100%', boxSizing: 'border-box', fontSize: 'var(--font-size-sm)' }}
        />
      </div>
    </div>
  )
}

function ImagePicker({
  onSelect,
  onImport,
  pendingImage,
  onCancelPending
}: {
  onSelect?: (image: QuestionImage) => void
  onImport?: () => void
  pendingImage?: PendingImage | null
  onCancelPending?: () => void
}): React.JSX.Element {
  /* ---------- States and references ---------- */

  const PAGE_SIZE = 25

  // the text written in the input
  const [queryText, setQueryText] = useState<string>('')

  // the query
  const [query, setQuery] = useState<ImagesQuery>({
    sortBy: 'createdAt',
    sortDir: 'desc',
    page: 1,
    pageSize: PAGE_SIZE
  })

  const [result, setResult] = useState<ImagesSheet | null>(null)
  const [loading, setLoading] = useState(false)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [reloadKey, setReloadKey] = useState(0)
  const [deletingImage, setDeletingImage] = useState<QuestionImage | null>(null)

  /* ---------- Effects ---------- */

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getImages(query)
      .then(async (sheet) => {
        if (cancelled) return
        setResult(sheet)
        const entries = await Promise.all(
          sheet.items.map(async (img) => [img.publicId, await getImageUrl(img.fileName)] as const)
        )
        if (cancelled) return
        setUrls(Object.fromEntries(entries))
      })
      .catch((error) => {
        console.error('Failed to load images', error)
        if (!cancelled) setResult(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [query, reloadKey])

  /* ---------- Event handling ---------- */

  const startCreate = (): void => {
    onImport?.()
  }

  const handleValidateNewImage = async (name: string): Promise<void> => {
    if (!pendingImage) return
    try {
      const data = await pendingImage.file.arrayBuffer()
      const label = name.trim()
      // Le label est envoyé directement avec le fichier : plus besoin d'un
      // second appel updateImage (qui pouvait échouer silencieusement).
      const uploaded = await uploadImage(
        {
          name: pendingImage.file.name,
          type: pendingImage.file.type || 'image/webp',
          data
        },
        label
      )
      onCancelPending?.()
      setReloadKey((k) => k + 1)
      // sélectionne automatiquement l'image venant d'être ajoutée
      onSelect?.(uploaded)
    } catch (error) {
      console.error('Image upload failed', error)
    }
  }

  const handleDeleteImage = async (image: QuestionImage): Promise<void> => {
    try {
      await deleteImage(image.publicId)
      setReloadKey((k) => k + 1)
    } catch (error) {
      console.error('Image delete failed', error)
      const message = error instanceof Error ? error.message : ''
      if (message.includes('409') || message.toLowerCase().includes('utilisée')) {
        window.alert('Cette image est utilisée par des questions et ne peut pas être supprimée.')
      } else {
        window.alert("La suppression de l'image a échoué.")
      }
    }
  }

  const handleRequestDelete = (image: QuestionImage): void => {
    const knownUrl = urls[image.publicId]
    if (knownUrl) {
      setDeletingImage(image)
      return
    }
    void getImageUrl(image.fileName).then((url) => {
      setUrls((prev) => ({ ...prev, [image.publicId]: url }))
      setDeletingImage(image)
    })
  }

  const handleKeyDown = (_event: React.KeyboardEvent<HTMLDivElement>): void => {}

  /* ---------- Rendering ---------- */
  return (
    <div className="radial-bg page" onKeyDown={handleKeyDown}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
        <input
          className="input"
          type="text"
          placeholder="Rechercher une image"
          value={queryText}
          onChange={(event) => {
            const value = event.target.value
            setQueryText(value)
            setQuery((prev) => ({ ...prev, search: value || undefined, page: 1 }))
          }}
          style={{ flex: 1 }}
        />
        <button type="button" className="btn btn--fab" onClick={startCreate}>
          <Plus size={50} />
        </button>
      </span>

      {loading && <p>Chargement...</p>}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          gap: 'var(--spacing-3)',
          marginTop: 'var(--spacing-4)'
        }}
      >
        {pendingImage && (
          <NewImage
            image={pendingImage}
            onCancel={() => onCancelPending?.()}
            onValidate={(name) => {
              void handleValidateNewImage(name)
            }}
          />
        )}
        {(result?.items ?? []).map((img) => (
          <Image
            key={img.publicId}
            src={urls[img.publicId] ?? ''}
            text={img.label ?? img.fileName}
            image={img}
            onClick={() => onSelect?.(img)}
            onRenamed={() => setReloadKey((k) => k + 1)}
            onDelete={handleRequestDelete}
          />
        ))}
      </div>

      {result && result.totalPages > 1 && (
        <div style={{ display: 'flex', gap: 'var(--spacing-2)', marginTop: 'var(--spacing-4)' }}>
          <button
            type="button"
            className="btn btn--text"
            disabled={query.page <= 1}
            onClick={() => setQuery((prev) => ({ ...prev, page: prev.page - 1 }))}
          >
            Précédent
          </button>
          <span>{`${result.page} / ${result.totalPages}`}</span>
          <button
            type="button"
            className="btn btn--text"
            disabled={query.page >= result.totalPages}
            onClick={() => setQuery((prev) => ({ ...prev, page: prev.page + 1 }))}
          >
            Suivant
          </button>
        </div>
      )}

      {deletingImage &&
        createPortal(
          <DeleteConfirmModal
            visible
            imageUrl={urls[deletingImage.publicId]}
            imageLabel={deletingImage.label ?? deletingImage.fileName}
            onCancel={() => setDeletingImage(null)}
            onConfirm={() => {
              const image = deletingImage
              setDeletingImage(null)
              void handleDeleteImage(image)
            }}
          />,
          document.body
        )}
    </div>
  )
}

export default ImagePicker
