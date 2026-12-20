import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Course, Question, QuestionInput } from '../../../../shared/types'
import { useSearchParams } from 'react-router-dom'
import {
  QUESTION_TYPE_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPES_WITHOUT_ANSWER,
  QuestionType
} from '../../../../shared/question-types'
import { Camera, X } from 'lucide-react'
import { getCourses, getImageUrl } from '@renderer/services/api'
import QuestionCard from '@renderer/components/QuestionCard'
import ChooseImageModal from './ChooseImageModal'

/* ---------- States and references ---------- */

type FieldKey = 'course' | 'question' | 'source' | 'type' | 'answer'

/*priority order for focus / scroll to first invalid field */
const FIELD_ORDER: FieldKey[] = ['course', 'question', 'source', 'type', 'answer']

/** True/False : the route question/create get answer/history pre fielded */
const TRUE_FALSE_VALUES: Partial<Record<QuestionType, { answer: string; history: string }>> = {
  True: { answer: 'True', history: 'Vrai' },
  False: { answer: 'False', history: 'Faux' }
}

/** A type requiring an answer and a history (all except True/False). */
const requiresAnswer = (type: QuestionType): boolean => !QUESTION_TYPES_WITHOUT_ANSWER.has(type)

/* --------- Sub-components & helpers ---------- */

interface FieldAria {
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** Returns accessibility attributes for a field with an error:
 *  aria-invalid + link to the error message
 * (rendered by <FormField> under the id "<id>-error"). */

function fieldAria(id: string, error?: string): FieldAria {
  return {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined
  }
}

interface FormFieldProps {
  id: string
  error?: string
  /** Incremented on each failed submission : serves as key for replaying the shake animation. */
  shakeKey: number
  children: ReactNode
}

/** Form field : label + content + error message.
 * When `error` is defined, applies red border/background + shake,
 * and re-renders the field via `key` so that the animation replays on each new attempt. */
function FormField({ id, error, shakeKey, children }: FormFieldProps): React.JSX.Element {
  return (
    <div
      key={error ? shakeKey : undefined}
      className={`new-question-field${error ? ' has-error shake' : ''}`}
    >
      {children}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

interface CourseComboboxProps {
  inputRef: React.RefObject<HTMLInputElement | null>
  courses: Course[]
  courseId: number | ''
  error?: string
  /** Emit the selected course (selection) or '' (deselection while typing). */
  onChange: (courseId: number | '') => void
}

/* ---------- Course Combobox ---------- */

/** Combobox "Cours" : field text + list filtered according to the typed text. */
function CourseCombobox({
  inputRef,
  courses,
  courseId,
  error,
  onChange
}: CourseComboboxProps): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)

  const selectedCourse = courses.find((course) => course.id === courseId)
  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  // The input shows the name of the chosen course (by URL or click), otherwise the typed text.
  const value = selectedCourse ? selectedCourse.name : query

  // Close the list when clicking outside the combobox.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  const handleInput = (text: string): void => {
    setQuery(text)
    setActiveIndex(-1)
    setOpen(true)
    if (selectedCourse && text.trim().toLowerCase() !== selectedCourse.name.toLowerCase()) {
      onChange('')
    }
  }

  const selectCourse = (course: Course): void => {
    setQuery(course.name)
    setOpen(false)
    setActiveIndex(-1)
    onChange(course.id)
  }

  // Keyboard navigation : arrows move the highlight, Enter selects, Escape closes.
  // (The form does not intercept arrows in an input.)
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (filteredCourses.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((i) => (i + 1) % filteredCourses.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return
      setActiveIndex((i) => (i - 1 + filteredCourses.length) % filteredCourses.length)
    } else if (event.key === 'Enter') {
      if (open && filteredCourses[activeIndex]) {
        event.preventDefault()
        selectCourse(filteredCourses[activeIndex])
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="combobox" ref={rootRef}>
      <input
        id="course"
        className="input"
        style={{ width: '100%' }}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Cours :"
        autoComplete="off"
        placeholder="Choisir un cours"
        value={value}
        aria-expanded={open}
        aria-controls="course-listbox"
        aria-autocomplete="list"
        aria-activedescendant={
          open && activeIndex >= 0 ? `course-option-${activeIndex}` : undefined
        }
        {...fieldAria('course', error)}
        onChange={(event) => handleInput(event.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {open && filteredCourses.length > 0 && (
        <ul className="listbox" id="course-listbox" role="listbox">
          {filteredCourses.map((course, index) => (
            <li
              key={course.id}
              id={`course-option-${index}`}
              role="option"
              aria-selected={course.id === courseId}
              className={[
                index === activeIndex ? 'active' : '',
                course.id === courseId ? 'selected' : ''
              ]
                .join(' ')
                .trim()}
              onMouseDown={(event) => {
                event.preventDefault()
                selectCourse(course)
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {course.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface TypeComboboxProps {
  inputRef: React.RefObject<HTMLInputElement | null>
  value: QuestionType | null
  error?: string
  onChange: (type: QuestionType) => void
}

const GRID_ORDER: QuestionType[] = ['Text', 'Number', 'Multiple choice', 'True', 'False']

const NEIGHBORS: Record<
  QuestionType,
  Partial<Record<'up' | 'down' | 'left' | 'right', QuestionType>>
> = {
  Text: { up: 'Number', down: 'Number', left: 'True', right: 'Multiple choice' },
  Number: { up: 'Text', down: 'Text', left: 'False', right: 'Multiple choice' },
  'Multiple choice': { left: 'Text', right: 'True', up: 'True', down: 'False' },
  True: { up: 'False', down: 'False', left: 'Multiple choice', right: 'Text' },
  False: { up: 'True', down: 'True', left: 'Multiple choice', right: 'Number' }
}

function TypeCombobox({ inputRef, value, error, onChange }: TypeComboboxProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const [activeType, setActiveType] = useState<QuestionType | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent): void => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setOpen(true)
        setActiveType(value ?? GRID_ORDER[0])
      }
      return
    }
    const cur = activeType ?? GRID_ORDER[0]
    const move = (dir: 'up' | 'down' | 'left' | 'right'): void => {
      const next = NEIGHBORS[cur][dir]
      if (next) setActiveType(next)
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      move('down')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      move('up')
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      move('right')
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      move('left')
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeType) {
        onChange(activeType)
        setOpen(false)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="combobox" ref={rootRef}>
      <input
        id="type"
        ref={inputRef}
        type="text"
        readOnly
        role="combobox"
        aria-expanded={open}
        aria-controls="type-listbox"
        aria-autocomplete="none"
        className="input"
        style={{ width: '100%', cursor: 'pointer' }}
        value={value ? QUESTION_TYPE_LABELS[value] : 'Choisir un type'}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        {...fieldAria('type', error)}
      />
      {open && (
        <ul className="listbox type-grid" id="type-listbox" role="listbox">
          {QUESTION_TYPES.map((t) => {
            const isLeft = t === 'Text' || t === 'Number'
            const isCenter = t === 'Multiple choice'
            const isRight = t === 'True' || t === 'False'
            const colClass = isLeft ? 'col-left' : isCenter ? 'col-center' : 'col-right'
            return (
              <li
                key={t}
                role="option"
                aria-selected={t === value}
                className={[
                  t === activeType ? 'active' : '',
                  t === value ? 'selected' : '',
                  isRight ? 'type-truefalse' : '',
                  colClass
                ]
                  .join(' ')
                  .trim()}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onChange(t)
                  setOpen(false)
                }}
                onMouseEnter={() => setActiveType(t)}
              >
                {QUESTION_TYPE_LABELS[t]}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

interface QuestionFormProps {
  mode: 'create' | 'edit'
  initialQuestion?: Question
  onSubmit: (question: QuestionInput) => void | Promise<void>
  onCancel: () => void
}

function QuestionForm({
  mode,
  initialQuestion,
  onSubmit,
  onCancel
}: QuestionFormProps): React.JSX.Element {
  void onCancel
  /* ----------- State of the form ---------- */
  const [courses, setCourses] = useState<Course[]>([])
  const [searchParams, setSearchParams] = useSearchParams()
  const [question, setQuestion] = useState(initialQuestion?.question ?? '')
  const [source, setSource] = useState(initialQuestion?.source ?? '')
  const [type, setType] = useState<QuestionType | null>(initialQuestion?.type ?? null)
  const [answer, setAnswer] = useState(initialQuestion?.answer ?? '')
  const [courseId, setCourseId] = useState<number | ''>(() => {
    if (initialQuestion?.courseId) return initialQuestion.courseId
    const fromUrl = Number(searchParams.get('course'))
    return Number.isFinite(fromUrl) && fromUrl > 0 ? fromUrl : ''
  })

  /* ---------- Submission and validation state ---------- */
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [shakeKey, setShakeKey] = useState(0)
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [showAnswer, setShowAnswer] = useState(mode === 'edit' ? false : true)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageId, setImageId] = useState<number | null>(initialQuestion?.imageId ?? null)

  useEffect(() => {
    const fileName = initialQuestion?.imageFileName
    if (!fileName) return
    let cancelled = false
    getImageUrl(fileName).then((url) => {
      if (!cancelled) setImagePreview((prev) => prev ?? url)
    })
    return () => {
      cancelled = true
    }
  }, [initialQuestion?.imageFileName])

  /* ---------- Refs ---------- */
  const formRef = useRef<HTMLFormElement>(null)
  // Mirror of the type : setState is async,
  // but True/False submits immediately — handleSubmit must read a reliable type.
  const typeRef = useRef<QuestionType | null>(initialQuestion?.type ?? null)
  const courseRef = useRef<HTMLInputElement>(null)
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const sourceRef = useRef<HTMLInputElement>(null)
  const typeFieldRef = useRef<HTMLDivElement>(null)
  const answerRef = useRef<HTMLInputElement>(null)
  // last shakeKey already handled : prevents regaining focus during typing
  // when errors change without new submission.
  const focusedShakeKey = useRef(0)

  /* ---------- Effects ---------- */
  // First load
  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch((error) => {
        console.error('Impossible to load courses', error)
      })
  }, [])

  // (Pre-fill is handled by lazy state initializers above.)

  // Select Course
  const selectedCourse = courses.find((course) => course.id === courseId)
  const courseName = selectedCourse?.name

  /* ---------- Image ---------- */

  const clearImage = (): void => {
    if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview)
    setImagePreview(null)
    setImageId(null)
  }



  /* ---------- Validation ---------- */

  // Validate every field in : send a error message by field
  const validate = (
    courseId: number,
    question: string,
    source: string,
    currentType: QuestionType | null,
    answer: string
  ): Partial<Record<FieldKey, string>> => {
    const errs: Partial<Record<FieldKey, string>> = {}
    if (!courseId) errs.course = 'Choisissez un cours'
    if (!question.trim()) errs.question = 'La question est requise'
    if (!source.trim()) errs.source = 'La source est requise'
    if (currentType === null) errs.type = 'Choisissez un type de question'
    if (currentType !== null && requiresAnswer(currentType)) {
      if (!answer.trim()) errs.answer = 'La réponse est requise'
    }
    return errs
  }

  // Delete the error when the user corrects it
  // The red border gets away
  const clearError = (key: FieldKey): void => {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  // After a failed submit, focus + scroll to the first invalid field
  useEffect(() => {
    if (shakeKey === 0 || focusedShakeKey.current === shakeKey) return
    focusedShakeKey.current = shakeKey
    const firstInvalid = FIELD_ORDER.find((key) => errors[key])
    if (!firstInvalid) return
    const refsByKey: Record<FieldKey, HTMLElement | null> = {
      course: courseRef.current,
      question: questionRef.current,
      source: sourceRef.current,
      type: typeFieldRef.current,
      answer: answerRef.current
    }
    const el = refsByKey[firstInvalid]
    el?.focus()
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [shakeKey, errors])

  /* ----------- Event management ---------- */

  // Load selected course (by combobox) : URL updated
  const handleCourseChange = (value: number | ''): void => {
    setCourseId(value)
    clearError('course')
    if (value === '') {
      setSearchParams({})
    } else {
      setSearchParams({ course: String(value) })
    }
  }

  // Submiting : Save button and True/False get here
  // Validate every field then send to the server through the IPC channel
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const currentCourseId = courseId
    const currentType = typeRef.current

    // Every failed field get a red border and a message, the first one gets focus + scroll + shake (shakeKey)
    const errs = validate(
      typeof currentCourseId === 'number' ? currentCourseId : 0,
      question,
      source,
      currentType,
      answer
    )
    const firstInvalid = FIELD_ORDER.find((key) => errs[key])
    if (firstInvalid) {
      setErrors(errs)
      setShakeKey((k) => k + 1)
      return
    }

    setErrors({})
    // Typescript can't induct from the result of validate() that the type is defined here
    if (currentType === null) return

    setSubmitting(true)
    setSubmitError('')
    setSubmitSuccess(false)
    try {
      // True/False : answer/history pre-field by a click
      const tf = TRUE_FALSE_VALUES[currentType]
      await onSubmit({
        courseId: typeof currentCourseId === 'number' ? currentCourseId : 0,
        question: question.trim(),
        source: source.trim(),
        type: currentType,
        answer: tf?.answer ?? answer.trim(),
        history: tf?.history ?? answer.trim().split(':=:')[0].trim(),
        imageId
      })

      // Success : dump the question, the type, the answer and the history
      // keep the course and the source
      setQuestion('')
      setType(null)
      typeRef.current = null
      setAnswer('')
      clearImage()
      setSubmitSuccess(true)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Échec de la sauvegarde')
    } finally {
      setSubmitting(false)
    }
  }

  // Keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>): void => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    const active = document.activeElement
    // In a text field, the user navigate with tab
    if (
      active instanceof HTMLTextAreaElement ||
      (active instanceof HTMLInputElement && active.type !== 'button' && active.type !== 'submit')
    ) {
      return
    }
    const targets = Array.from(
      formRef.current?.querySelectorAll<HTMLElement>('textarea, input, button') ?? []
    )
    const currentIndex = targets.indexOf(active as HTMLElement)
    if (currentIndex === -1) {
      const fallback = event.key === 'ArrowDown' ? targets[0] : targets[targets.length - 1]
      fallback?.focus()
      return
    }
    const step = event.key === 'ArrowDown' ? 1 : -1
    const nextIndex = (currentIndex + step + targets.length) % targets.length
    targets[nextIndex].focus()
    event.preventDefault()
  }

  // Answer/History + Submit Button Pannel
  // Only for type with answers
  const showAnswerSection = type !== null && requiresAnswer(type)

  return (
    <div
      className="radial-bg new-question-page"
      style={{ flexDirection: 'row', alignItems: 'flex-start' }}
    >
      <form
        ref={formRef}
        onKeyDown={handleKeyDown}
        onSubmit={handleSubmit}
        style={{ flex: 1, minWidth: 0, marginRight: 'var(--spacing-5)' }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            padding: 'var(--spacing-3)'
          }}
        >
          {!imagePreview ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                width: '100%'
              }}
            >
              {mode === 'create' && (
                <span
                  style={{
                    flex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    fontSize: 'var(--font-size-only)',
                    margin: 'var(--spacing-5)'
                  }}
                >
                  Créer une nouvelle question :
                </span>
              )}
              <span className="tooltip">
                <button
                  type="button"
                  className="btn btn--icon btn--fab"
                  onClick={() => setImagePickerOpen(true)}
                >
                  <Camera size={16} />
                </button>
                <span className="tooltip-text">Ajouter une image</span>
              </span>
            </div>
          ) : (
            <div style={{ position: 'relative', width: '100%' }}>
              <img
                src={imagePreview}
                alt="Aperçu"
                style={{
                  display: 'block',
                  width: '100%',
                  maxHeight: 240,
                  borderRadius: 'var(--radius-md)',
                  objectFit: 'contain'
                }}
              />
              <div style={{ position: 'absolute', top: 4, right: 4, display: 'flex', gap: 4 }}>
                <span className="tooltip">
                  <button
                    type="button"
                    className="btn btn--icon btn--fab"
                    aria-label="Changer l'image"
                    onClick={() => setImagePickerOpen(true)}
                  >
                    <Camera size={14} />
                  </button>
                  <span className="tooltip-text">Changer l'image</span>
                </span>
                <button
                  type="button"
                  className="btn btn--icon btn--fab"
                  aria-label="Retirer l'image"
                  onClick={clearImage}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
        <FormField id="course" error={errors.course} shakeKey={shakeKey}>
          <CourseCombobox
            inputRef={courseRef}
            courses={courses}
            courseId={courseId}
            error={errors.course}
            onChange={handleCourseChange}
          />
        </FormField>

        <FormField id="source" error={errors.source} shakeKey={shakeKey}>
          <input
            className="input"
            id="source"
            aria-label="Source :"
            placeholder="Source"
            ref={sourceRef}
            value={source}
            {...fieldAria('source', errors.source)}
            onChange={(event) => {
              setSource(event.target.value)
              clearError('source')
            }}
            style={{ marginTop: 'var(--spacing-5)', marginBottom: 'var(--spacing-5)' }}
          />
        </FormField>

        <FormField id="question" error={errors.question} shakeKey={shakeKey}>
          <textarea
            id="question"
            ref={questionRef}
            rows={5}
            autoFocus
            aria-label="Question :"
            value={question}
            {...fieldAria('question', errors.question)}
            onChange={(event) => {
              setQuestion(event.target.value)
              clearError('question')
            }}
            placeholder="Question"
            className="input"
            style={{
              marginTop: 'var(--spacing-5)',
              marginBottom: 'var(--spacing-5)',
              resize: 'none'
            }}
          />
        </FormField>

        {showAnswer ? (
          <>
            <FormField id="type" error={errors.type} shakeKey={shakeKey}>
              <TypeCombobox
                inputRef={typeFieldRef as React.RefObject<HTMLInputElement | null>}
                value={type}
                error={errors.type}
                onChange={(t) => {
                  setType(t)
                  typeRef.current = t
                  clearError('type')
                  if (!requiresAnswer(t)) {
                    formRef.current?.requestSubmit()
                  }
                }}
              />
            </FormField>

            {showAnswerSection && (
              <div className="answer-section">
                <FormField id="answer" error={errors.answer} shakeKey={shakeKey}>
                  <input
                    placeholder="Réponse"
                    className="input"
                    id="answer"
                    ref={answerRef}
                    type="text"
                    value={answer}
                    {...fieldAria('answer', errors.answer)}
                    onChange={(event) => {
                      setAnswer(event.target.value)
                      clearError('answer')
                    }}
                    style={{ marginTop: 'var(--spacing-5)', marginBottom: 'var(--spacing-5)' }}
                  />
                </FormField>
              </div>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-around' }}>
            <button type="submit" className="btn btn--filled">
              Modifier
            </button>
            <button type="button" className="btn btn--outlined" onClick={() => setShowAnswer(true)}>
              Afficher la réponse
            </button>
          </div>
        )}

        {/* Global feedback after submiting (network error or success)*/}
        {(submitError || submitSuccess) && (
          <p className={`submit-feedback ${submitError ? 'error' : 'success'}`}>
            {submitError || 'Question enregistrée'}
          </p>
        )}

        {/* True/False save directly with a click*/}
        {showAnswerSection && showAnswer && (
          <button
            type="submit"
            className="btn btn--filled"
            disabled={submitting}
            style={{
              display: 'flex',
              flex: 1,
              width: '80%',
              margin: '0 auto',
              marginTop: 'var(--spacing-5)',
              fontSize: 'var(--font-size-lg)',
              justifyContent: 'center'
            }}
          >
            {mode === 'create' ? 'Sauvegarder' : 'Modifier'}
          </button>
        )}
      </form>
      {/* Right column : Question Preview and Note Pad*/}
      <div
        style={{
          flex: '0 0 50%',
          marginLeft: 'auto',
          display: 'flex',
          alignSelf: 'stretch',
          flexDirection: 'column',
          marginRight: 'var(--spacing-5)'
        }}
      >
        <div style={{ pointerEvents: 'none', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <QuestionCard
            courseName={courseName}
            source={source}
            question={question}
            answer={answer}
            history={
              type && !requiresAnswer(type)
                ? (TRUE_FALSE_VALUES[type]?.history ?? '')
                : answer.trim().split(':=:')[0].trim()
            }
            showAnswer={showAnswer}
            imageUrl={imagePreview}
          />
        </div>
        {mode === 'create' && (
          <FormField id="notePad" shakeKey={shakeKey}>
            <textarea
              placeholder="Bloc-notes"
              className="input"
              rows={8}
              style={{ flex: 1, marginTop: 'var(--spacing-5)', resize: 'none' }}
            />
          </FormField>
        )}
      </div>
      <ChooseImageModal
        visible={imagePickerOpen}
        onCancel={() => setImagePickerOpen(false)}
        onSelect={async (image) => {
          setImageId(image.id)
          setImagePreview(await window.api.getImageUrl(image.fileName))
          setImagePickerOpen(false)
        }}
      />
    </div>
  )
}

export default QuestionForm
