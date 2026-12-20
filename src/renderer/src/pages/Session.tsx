import { useCallback, useEffect, useRef, useState } from 'react'
import type { Course } from '../../../shared/types'
import { splitSentences } from '../../../shared/sentences'
import { getCourses, getImageUrl, answerQuestion as submitAnswer } from '@renderer/services/api'
import { useQuestion } from '@renderer/hooks/useQuestion'
import { useSentenceReveal } from '@renderer/hooks/useSentenceReveal'
import { useAnswer } from '@renderer/hooks/useAnswer'
import { isAnswerCorrect } from '@renderer/lib/answers'
import SessionHeader from '@renderer/components/question/SessionHeader'
import QuestionToolbar from '@renderer/components/question/QuestionToolbar'
import QuestionCard from '@renderer/components/question/QuestionCard'
import QuestionCardContainer from '@renderer/components/question/QuestionCardContainer'
import AnswerPanel from '@renderer/components/question/AnswerPanel'
import TransitionScreen from '@renderer/components/question/TransitionScreen'
import DetailsMenu, { DetailRow } from '@renderer/components/question/DetailsMenu'
import DeleteConfirmModal from '@renderer/components/question/DeleteConfirmModal'
import EditQuestionModal from '@renderer/components/question/EditQuestionModal'
import FeedbackScreen from '@renderer/components/question/FeedbackScreen'


function Session(): React.JSX.Element {
  /* ---------- States and references ---------- */
  /* Constants :
   * question : current question, null if none available
   * sessionKey : unique key for the current question, used to reset animations
   * stats : statistics about the session (answeredCount, dailyQuestionGoal)
   * loading : true if the question is being loaded
   * error : error message if loading failed
   * reload : function to reload the question
   * loadNext : function to load the next question
   * setFlag : function to flag/unflag the current question
   * deleteQuestion : function to delete the current question
   */
  const {
    question,
    sessionKey,
    stats,
    loading,
    error,
    reload,
    loadNext,
    setFlag,
    patchQuestion,
    deleteQuestion
  } = useQuestion()

  // Courses : loaded from the server
  const [courses, setCourses] = useState<Course[]>([])

  // Transition : null if no transition, otherwise contains the verdict of the previous question and its history
  const [transition, setTransition] = useState<{
    correct: boolean
    history: string
  } | null>(null)

  // states of the current page
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [questionImageUrl, setQuestionImageUrl] = useState<string | null>(null)
  const [editQuestionOpen, setEditQuestionOpen] = useState(false)
  const [editMessageOpen, setEditMessageOpen] = useState(false)

  /* ---------- Effects ---------- */
  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch(() => setCourses([]))
  }, [])

  // Résout l'URL de l'image de la question (carte + dialog de suppression).
  useEffect(() => {
    const fileName = question?.imageFileName
    if (!fileName) {
      setQuestionImageUrl(null)
      return
    }
    let cancelled = false
    getImageUrl(fileName).then((url) => {
      if (!cancelled) setQuestionImageUrl(url)
    })
    return () => {
      cancelled = true
    }
  }, [question?.imageFileName])

  // sentences : array of sentences of the current question, empty if no question
  const sentences = question ? splitSentences(question.question) : []

  // ref to the input of the answer panel, used to focus it when the sentences are revealed
  const inputRef = useRef<HTMLInputElement>(null)

  // focusAnswerInput : function to focus the input of the answer panel, used in useSentenceReveal
  const focusAnswerInput = useCallback((): void => {
    inputRef.current?.focus()
  }, [])

  // visible : number of sentences currently revealed, used to animate the sentences
  const visible = useSentenceReveal(sessionKey, sentences.length, focusAnswerInput)

  // useAnswer : hook to manage the answer of the current question, used to disable the answer panel when an answer is selected
  const { selectedAnswer, answerQuestion } = useAnswer(sessionKey)

  // handleAnswer : function to handle the answer of the current question, used in the answer panel
  const handleAnswer = async (value: string): Promise<void> => {
    answerQuestion(value)
    if (question !== null) {
      const correct = isAnswerCorrect(question.answer, value, question.type)
      setLastCorrect(correct)
      // DONT load the next question until the transition is finished
      // otherwise the user would see the next question before the transition is finished
      setTransition({ correct, history: question.history })
      try {
        await submitAnswer(question.id, correct)
      } catch {
        // The answer is already stored locally
      }
    }
  }

  /* On the end of the transition
   * we load the next question and remove the transition screen
   */
  const handleNext = async (): Promise<void> => {
    await loadNext()
    setTransition(null)
  }

  // Deleting confirmed : close the dialog then delete the question (soft delete)
  const handleDelete = (): void => {
    setDeleteConfirmOpen(false)
    setQuestionImageUrl(null)
    deleteQuestion()
  }

  // Ring color on the edges of the screen when the new question is displayed
  const flash: 'success' | 'error' | null =
    lastCorrect === null ? null : lastCorrect ? 'success' : 'error'

  // During the transition, the ring is not displayed
  const showFlash = flash !== null && transition === null

  // Find course name of the current question, if any
  const courseName = question
    ? courses.find((course) => course.id === question.courseId)?.name
    : undefined

  // is the current question revealed (all sentences are visible)
  const revealed = visible >= sentences.length

  return (
    <div className="radial-bg session-page" data-testid="session-root">
      <SessionHeader
        answeredCount={stats.answeredCount}
        dailyQuestionGoal={stats.dailyQuestionGoal}
        flagged={question?.flagged ?? false}
        onDetails={() => setDetailsOpen(true)}
        onFlag={setFlag}
        onDelete={() => setDeleteConfirmOpen(true)}
        onEdit={() => setEditQuestionOpen(true)}
      />

      {/* Ring on the edges of the screen, colored by the verdict of the previous answer
          ; replayed at each new question (key = sessionKey). */}
      {showFlash && (
        <div key={sessionKey ?? 0} className={`flash-ring ${flash}`} aria-hidden="true" />
      )}

      {loading && <p className="question-message">Chargement…</p>}

      {!loading && error && (
        <div className="question-message error">
          <p>{error}</p>
          <button type="button" onClick={reload}>
            Réessayer
          </button>
        </div>
      )}

      {!loading && !error && question === null && (
        <p className="question-message">Aucune question disponible pour le moment.</p>
      )}

      {!loading && !error && question !== null && transition === null && (
        <div className="question-session">
          <QuestionToolbar question={question} />
          <QuestionCardContainer>
            <QuestionCard sentences={sentences} visible={visible} imageUrl={questionImageUrl} />
          </QuestionCardContainer>
          {/* The answerPanel is rendered from the beginning to set the right place*/}
          <div className={revealed ? 'answer-slot' : 'answer-slot is-hidden'}>
            <AnswerPanel
              question={question}
              sessionKey={sessionKey}
              disabled={selectedAnswer !== null}
              onAnswer={handleAnswer}
              inputRef={inputRef}
            />
          </div>
        </div>
      )}

      {transition !== null && (
        <TransitionScreen
          correct={transition.correct}
          history={transition.history}
          autoAdvanceMs={transition.correct ? 500 : undefined}
          onNext={handleNext}
        />
      )}



      {question !== null && (
        <DetailsMenu
          opened={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          onBackdrop={() => setDetailsOpen(false)}
        >
          <DetailRow label="Thème" value={courseName ?? '—'} />
          <DetailRow label="Maîtrise" value={String(question.grade)} />
          <DetailRow label="Source" value={question.source} />
          <DetailRow label="Créée le" value={formatDate(question.createdAt)} />
          <DetailRow label="Mise à jour" value={formatDate(question.updatedAt)} />
          <DetailRow label="Posée" value={`${question.askCount} fois`} />
          <DetailRow
            label="Dernière réponse"
            value={
              question.lastCorrect === null
                ? 'Jamais répondu'
                : question.lastCorrect
                  ? 'Correcte'
                  : 'Incorrecte'
            }
          />
        </DetailsMenu>
      )}

      <DeleteConfirmModal
        visible={deleteConfirmOpen}
        questionLabel={question?.question ?? ''}
        imageUrl={questionImageUrl ?? undefined}
        imageLabel={question?.question}
        title="Supprimer la question ?"
        hint="Elle sera retirée de la révision après synchronisation."
        onCancel={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDelete}
      />

      <EditQuestionModal
        visible={editQuestionOpen}
        question={question!}
        onCancel={() => setEditQuestionOpen(false)}
        onFadeComplete={(payload) => {
          setEditQuestionOpen(false)
          patchQuestion(payload)
          // recharge pour récupérer imageFileName à jour si l'image a changé
          if (payload.imageId !== undefined) reload()
          setEditMessageOpen(true)
        }}
      />

      {editMessageOpen && (
        <FeedbackScreen
          message="La question a bien été modifiée"
          color="success"
          autoAdvanceMs={800}
          onNext={() => {
            setEditMessageOpen(false)
          }}
        />
      )}
    </div>
  )
}

/** Date to French short format (jj/mm/aaaa). */
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

export default Session
