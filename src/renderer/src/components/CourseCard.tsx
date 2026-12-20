import { useState } from 'react'
import { Table, Plus, Trash2, Pencil, ChevronDown, Heart } from 'lucide-react'

interface CourseCardProps {
  name: string
  questionCount: number
  lastQuestion: string
  inList: boolean
  cardRef?: React.Ref<HTMLDivElement>
  onAdd?: () => void
  onDelete?: () => void
  onAddToList?: () => void
  onEdit?: (newName: string) => void
  onSheet?: () => void
}

function CourseCard({
  name,
  questionCount,
  lastQuestion,
  cardRef,
  onAdd,
  onDelete,
  onAddToList,
  onEdit,
  onSheet,
  inList
}: CourseCardProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)

  return (
    <div
      ref={cardRef}
      tabIndex={0}
      className="card"
      onKeyDown={(event) => {
        if (editing) return
        switch (event.key) {
          case 's':
            onSheet?.()
            break
          case 'a':
            onAdd?.()
            break
          case 'Enter':
            onAdd?.()
            break
          case 'Delete':
            if (questionCount === 0) onDelete?.()
            break
          case 'e':
            event.preventDefault()
            setEditing(true)
            break
          case 'h':
            onAddToList?.()
            break
          case 'd':
            setExpanded(!expanded)
            break
          default:
            break
        }
      }}
    >
      <div className="course-top">
        {editing ? (
          <input
            className="input card-primary-label"
            type="text"
            defaultValue={name}
            autoFocus
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setEditing(false)
                ;(event.currentTarget.closest('.card') as HTMLDivElement | null)?.focus()
              }
              if (event.key === 'Enter') {
                setEditing(false)
                onEdit?.((event.target as HTMLInputElement).value)
              }
              event.stopPropagation()
            }}
            spellCheck={false}
            onBlur={() => setEditing(false)}
            style={{ outline: 'none' }}
          ></input>
        ) : (
          <span className={'card-primary-label'}>{name}</span>
        )}
        <div className="course-actions">
          <span className="tooltip">
            <button type="button" className="btn btn--icon course-actions-button" onClick={onSheet}>
              <Table size={16} />
            </button>
            <span className="tooltip-text">s</span>
          </span>
          <span className="tooltip">
            <button type="button" className="btn btn--icon course-actions-button" onClick={onAdd}>
              <Plus size={16} />
            </button>
            <span className="tooltip-text">a</span>
          </span>
          <span className="tooltip">
            <button
              type="button"
              className={
                inList
                  ? 'btn btn--icon course-actions-button course-in-list'
                  : 'btn btn--icon course-actions-button'
              }
              title={inList ? 'Remove from list' : 'Add to list'}
              onClick={onAddToList}
            >
              <Heart size={16} />
            </button>
            <span className="tooltip-text">h</span>
          </span>
          <span className="tooltip">
            <button
              type="button"
              className="btn btn--icon course-actions-button"
              onClick={() => setEditing(true)}
            >
              <Pencil size={16} />
            </button>
            <span className="tooltip-text">e</span>
          </span>
          <button
            onClick={onDelete}
            className={
              questionCount > 0
                ? 'btn btn--icon course-actions-button btn--unactived'
                : 'btn btn--icon course-actions-button'
            }
            disabled={questionCount > 0}
            title={
              questionCount > 0
                ? 'Supprimez les questions avant de supprimer le cours'
                : 'Supprimer le cours'
            }
          >
            <Trash2 size={16} />
          </button>
          <span className="tooltip">
            <button
              className="btn btn--icon course-actions-button"
              onClick={() => setExpanded(!expanded)}
            >
              <ChevronDown size={16} className={expanded ? 'rotated' : ''} />
            </button>
            <span className="tooltip-text">d</span>
          </span>
        </div>
      </div>
      {expanded && (
        <div className="course-details">
          {questionCount} questions - Dernière question ajoutée le {lastQuestion}
        </div>
      )}
    </div>
  )
}

export default CourseCard
