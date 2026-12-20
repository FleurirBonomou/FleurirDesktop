import { useEffect, useState } from 'react'
import type { Question, QuestionInput } from '../../../../shared/types'
import { updateQuestion } from '@renderer/services/api'
import QuestionForm from './QuestionForm'

const FADE_OUT_MS = 300

function EditQuestionModal({
  visible,
  question,
  onCancel,
  onFadeComplete
}: {
  visible: boolean
  question: Question
  onCancel: () => void
  onFadeComplete: (payload: QuestionInput) => void
}): React.JSX.Element | null {
  const [closing, setClosing] = useState(false)
  const [prevVisible, setPrevVisible] = useState(visible)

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

  if (!visible) return null

  const handleSubmit = async (payload: QuestionInput): Promise<void> => {
    await updateQuestion(question.publicId, payload)
    // Fade the dialog out (with all its content), then notify the parent.
    setClosing(true)
    window.setTimeout(() => onFadeComplete(payload), FADE_OUT_MS)
  }

  return (
    <div className="edit-overlay" onClick={closing ? undefined : onCancel}>
      <div
        className={`edit-dialog radial-bg ${closing ? 'closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        <QuestionForm
          mode="edit"
          initialQuestion={question}
          onSubmit={handleSubmit}
          onCancel={onCancel}
        />
      </div>
    </div>
  )
}

export default EditQuestionModal