import { useReviewConfig } from '@renderer/hooks/useReviewConfig'
import { Info, Flag, Pencil, Trash2, Heart } from 'lucide-react'
import { useState } from 'react'

/**
 * Session header : green progress bar
 * Filled according to answeredCount/goal + action buttons (Details, Flag, Edit, Delete).
 * When the progress bar is hovered, it shows the number of answered questions and the daily goal on the left.
 */
function SessionHeader({
  answeredCount,
  dailyQuestionGoal,
  flagged,
  onDetails,
  onFlag,
  onDelete,
  onEdit
}: {
  answeredCount: number
  dailyQuestionGoal: number
  flagged: boolean
  onDetails: () => void
  onFlag: () => void
  onDelete: () => void
  onEdit: () => void
}): React.JSX.Element {
  const [progressBarHovered, setProgressBarHovered] = useState(false)

  const percent =
    dailyQuestionGoal > 0 ? Math.min(100, Math.round((answeredCount / dailyQuestionGoal) * 100)) : 0

  const config = useReviewConfig()

  const useList = config?.useList ?? false

  const questionGoaledReached = answeredCount > dailyQuestionGoal

  const showProgressBarLabel = questionGoaledReached || progressBarHovered

  const progressBarLabel = questionGoaledReached
    ? `${answeredCount}`
    : `${answeredCount} / ${dailyQuestionGoal}`

  return (
    <div className="session-header">
      <div className="session-actions">
        <button type="button" className="btn btn--icon btn--text" title="Liste" disabled={true}>
          <Heart size={18} fill={useList ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div
        className={showProgressBarLabel ? 'session-header-label' : 'session-header-label hidden'}
      >
        {progressBarLabel}
      </div>
      <div
        className="session-progress"
        onMouseEnter={() => setProgressBarHovered(true)}
        onMouseLeave={() => setProgressBarHovered(false)}
      >
        <div
          className="session-progress-fill"
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={dailyQuestionGoal}
          aria-valuenow={Math.min(answeredCount, dailyQuestionGoal)}
          aria-label={`${answeredCount} question(s) sur ${dailyQuestionGoal} aujourd'hui`}
        />
      </div>
      <div className="session-actions">
        <button
          type="button"
          className="btn btn--icon btn--text"
          title="Détails"
          onClick={onDetails}
        >
          <Info size={18} />
        </button>
        <button
          type="button"
          className={`btn btn--icon btn--text${flagged ? ' session-action-flagged' : ''}`}
          title={flagged ? 'Démarquer' : 'Marquer'}
          aria-pressed={flagged}
          onClick={onFlag}
        >
          <Flag size={18} fill={flagged ? 'currentColor' : 'none'} />
        </button>
        <button type="button" className="btn btn--icon btn--text" title="Modifier" onClick={onEdit}>
          <Pencil size={18} />
        </button>
        <button
          type="button"
          className="btn btn--icon btn--text session-action-delete"
          title="Supprimer"
          onClick={onDelete}
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  )
}

export default SessionHeader
