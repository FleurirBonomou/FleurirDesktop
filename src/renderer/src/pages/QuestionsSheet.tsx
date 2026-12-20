import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  type QuestionsSheet,
  type QuestionsQuery,
  type Course,
  type SortDirection,
  type Question
} from '../../../shared/types'
import { deleteQuestion, getCourses, getImageUrl, getQuestions } from '@renderer/services/api'
import LatexText from '@renderer/components/LatexText'
import { ChevronLeft, ChevronRight, Heart, Plus, X } from 'lucide-react'
import EditQuestionModal from '@renderer/components/question/EditQuestionModal'
import DeleteConfirmModal from '@renderer/components/question/DeleteConfirmModal'
import FeedbackScreen from '@renderer/components/question/FeedbackScreen'
import QuestionCard from '@renderer/components/QuestionCard'

type ColumnType =
  'question' | 'course' | 'source' | 'answer' | 'history' | 'grade' | 'createdAt' | 'updatedAt'

type Column = {
  id: string
  type: ColumnType
}

type RowMenuState = { x: number; y: number; question: Question } | null

const COLUMN_META: Record<ColumnType, { label: string; width: string; placeholder?: string }> = {
  question: { label: 'Question', width: '35%', placeholder: 'Search questions...' },
  course: { label: 'Cours', width: '15%' },
  source: { label: 'Source', width: '15%', placeholder: 'Search source...' },
  answer: { label: 'Réponse', width: '20%', placeholder: 'Search answer...' },
  history: { label: 'Historique', width: '20%', placeholder: 'Search history...' },
  grade: { label: 'Note', width: '10%' },
  createdAt: { label: 'Création', width: '20%' },
  updatedAt: { label: 'Modifié', width: '20%' }
}

const COLUMN_TYPES: ColumnType[] = [
  'question',
  'course',
  'source',
  'answer',
  'history',
  'grade',
  'createdAt',
  'updatedAt'
]

function CourseFilterCombobox({
  courses,
  courseId,
  onlyListed,
  onChange
}: {
  courses: Course[]
  courseId: number | undefined
  onlyListed: boolean
  onChange: (courseId: number | undefined) => void
}): React.JSX.Element {
  const [queryText, setQueryText] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [listStyle, setListStyle] = useState<React.CSSProperties>({})
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedCourse = courses.find((c) => c.id === courseId)
  const visibleCourses = onlyListed ? courses.filter((c) => c.inList) : courses
  const filtered = visibleCourses.filter((c) =>
    c.name.toLowerCase().includes(queryText.trim().toLowerCase())
  )
  const value = selectedCourse ? selectedCourse.name : queryText

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open || !inputRef.current) return
    const rect = inputRef.current.getBoundingClientRect()
    setListStyle({
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      zIndex: 1000
    })
  }, [open, value, visibleCourses.length])

  const handleInput = (text: string): void => {
    setQueryText(text)
    setActiveIndex(-1)
    setOpen(true)
    if (selectedCourse && text.trim().toLowerCase() !== selectedCourse.name.toLowerCase()) {
      onChange(undefined)
    }
    if (text.trim() === '') {
      onChange(undefined)
    }
  }

  const selectCourse = (course: Course): void => {
    setQueryText(course.name)
    setOpen(false)
    setActiveIndex(-1)
    onChange(course.id)
  }

  const clear = (): void => {
    setQueryText('')
    setOpen(false)
    setActiveIndex(-1)
    onChange(undefined)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) return
      setActiveIndex((i) => Math.max(i - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      if (open && filtered[activeIndex]) {
        event.preventDefault()
        selectCourse(filtered[activeIndex])
      }
    }
  }

  return (
    <div className="combobox" ref={rootRef}>
      <input
        ref={inputRef}
        className="input input--sheet"
        type="text"
        role="combobox"
        aria-label="Cours"
        autoComplete="off"
        placeholder="Tous les cours"
        value={value}
        aria-expanded={open}
        aria-controls="course-filter-listbox"
        aria-autocomplete="list"
        onChange={(e) => handleInput(e.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <ul className="listbox" id="course-filter-listbox" role="listbox" style={listStyle}>
          <li
            role="option"
            aria-selected={courseId === undefined}
            className={courseId === undefined ? 'selected' : ''}
            onMouseDown={(e) => {
              e.preventDefault()
              clear()
            }}
          >
            Tous les cours
          </li>
          {filtered.map((course, index) => (
            <li
              key={course.id}
              id={`course-filter-option-${index}`}
              role="option"
              aria-selected={course.id === courseId}
              className={[
                index === activeIndex ? 'active' : '',
                course.id === courseId ? 'selected' : ''
              ]
                .join(' ')
                .trim()}
              onMouseDown={(e) => {
                e.preventDefault()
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

function QuestionsSheet(): React.JSX.Element {
  // States
  const PAGE_SIZE = 20

  const NAV_REPEAT_COOLDOWN_MS = 120

  const [searchParams] = useSearchParams()
  const initialCourseId = Number(searchParams.get('courseId'))

  const [query, setQuery] = useState<QuestionsQuery>({
    sortBy: 'createdAt',
    sortDir: 'desc',
    page: 1,
    pageSize: PAGE_SIZE,
    courseId: Number.isInteger(initialCourseId) && initialCourseId > 0 ? initialCourseId : undefined
  })

  const [rowMenu, setRowMenu] = useState<RowMenuState>(null)

  const [courses, setCourses] = useState<Course[]>([])

  const [pageInput, setPageInput] = useState<string>('1')

  const [result, setResult] = useState<QuestionsSheet | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)

  const [editQuestionOpen, setEditQuestionOpen] = useState(false)

  const [editMessageOpen, setEditMessageOpen] = useState(false)

  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deletingQuestion, setDeletingQuestion] = useState<Question | null>(null)
  const [deletingImageUrl, setDeletingImageUrl] = useState<string | null>(null)

  const [reloadKey, setReloadKey] = useState(0)

  const [previewWidth, setPreviewWidth] = useState(420)

  const [columns, setColumns] = useState<Column[]>([
    { id: 'c-question', type: 'question' },
    { id: 'c-course', type: 'course' },
    { id: 'c-createdAt', type: 'createdAt' }
  ])

  const pendingFocus = useRef<'first' | 'last'>('first')

  const layoutRef = useRef<HTMLDivElement>(null)

  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([])
  const menuItemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const dragging = useRef(false)

  const restoreFocusId = useRef<number | null>(null)

  const lastNavAt = useRef(0)

  // Effect
  useEffect(() => {
    let ignore = false
    async function fetchQuestions(): Promise<void> {
      try {
        const data = await getQuestions(query)
        if (!ignore) setResult(data)
      } catch (error) {
        if (!ignore) console.error('Failed to fetch questions:', error)
      }
    }
    void fetchQuestions()
    return () => {
      ignore = true
    }
  }, [query, reloadKey])

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch((e) => console.error('Failed to fetch courses', e))
  }, [])

  useEffect(() => {
    if (!result || result.items.length === 0) return

    const restoreId = restoreFocusId.current
    restoreFocusId.current = null

    const active = document.activeElement
    if (active instanceof HTMLElement && active.closest('input, select, textarea')) return

    if (restoreId !== null) {
      const restoreIndex = result.items.findIndex((q) => q.id === restoreId)
      if (restoreIndex !== -1) {
        rowRefs.current.length = result.items.length
        focusRow(restoreIndex)
        return
      }
    }

    const index = pendingFocus.current === 'last' ? result.items.length - 1 : 0
    pendingFocus.current = 'first'
    rowRefs.current.length = result.items.length
    focusRow(index)
  }, [result])

  useEffect(() => {
    setPageInput(String(query.page))
  }, [query.page])

  useEffect(() => {
    if (!rowMenu) return
    const rowIndex = activeIndex
    const close = (): void => {
      setRowMenu(null)
      rowRefs.current[rowIndex]?.focus()
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') close()
    }

    window.addEventListener('click', close)
    window.addEventListener('scroll', close, true)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', close)
    }
  }, [rowMenu, activeIndex])

  useEffect(() => {
    if (!rowMenu) return
    menuItemRefs.current[0]?.focus()
  }, [rowMenu])

  useEffect(() => {
    function onMouseMove(e: MouseEvent): void {
      if (!dragging.current || !layoutRef.current) return
      const rect = layoutRef.current.getBoundingClientRect()
      const newWidth = rect.right - e.clientX
      const min = 280
      const max = rect.width - 360
      setPreviewWidth(Math.min(max, Math.max(min, newWidth)))
    }

    function onMouseUp(): void {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  function commitPageInput(): void {
    const parsed = Number(pageInput)
    if (!Number.isInteger(parsed)) {
      setPageInput(String(query.page))
      return
    }
    goToPage(parsed)
  }

  // Resizing

  function onMouseDown(e: React.MouseEvent): void {
    e.preventDefault()
    dragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  // Change filters

  function changeFilter(patch: Partial<QuestionsQuery>): void {
    setQuery((prev) => ({ ...prev, ...patch, page: 1 }))
  }

  function changeSort(
    field: 'grade' | 'createdAt' | 'updatedAt',
    value: SortDirection
  ): void {
    if (value === 'any') {
      changeFilter({ sortBy: 'updatedAt', sortDir: 'desc' })
    } else {
      changeFilter({ sortBy: field, sortDir: value })
    }
  }

  function sortValueFor(field: 'grade' | 'createdAt' | 'updatedAt'): SortDirection {
    return query.sortBy === field ? query.sortDir : 'any'
  }

  const activeQuestion = result?.items[activeIndex] ?? null

  // Got to page
  function goToPage(page: number): void {
    const totalPages = Math.max(result?.totalPages ?? 1, 1)
    const clamped = Math.min(Math.max(page, 1), totalPages)
    if (clamped === query.page) return
    setQuery((prev) => ({ ...prev, page: clamped }))
  }

  function focusRow(index: number): void {
    const row = rowRefs.current[index]
    if (!row) return
    setActiveIndex(index)
    row.focus()
  }

  function openEditor(question: Question): void {
    setEditingQuestion(question)
    setEditQuestionOpen(true)
  }

  function openDeleteConfirm(question: Question): void {
    setDeletingQuestion(question)
    const fileName = question.imageFileName
    if (!fileName) {
      setDeletingImageUrl(null)
    } else {
      void getImageUrl(fileName).then(setDeletingImageUrl)
    }
    setDeleteConfirmOpen(true)
  }

  async function handleDelete(): Promise<void> {
    if (!deletingQuestion) return
    try {
      await deleteQuestion(deletingQuestion.publicId)
      setDeleteConfirmOpen(false)
      setDeletingQuestion(null)
      setDeletingImageUrl(null)
      setReloadKey((k) => k + 1)
    } catch (error) {
      console.error('Failed to delete question:', error)
    }
  }

  function handleRowKeyDown(event: React.KeyboardEvent<HTMLTableRowElement>, index: number): void {
    const items = result?.items ?? []

    if (event.key === 'Enter') {
      event.preventDefault()
      const question = items[index]
      if (!question) return
      openEditor(question)
      return
    }

    if (event.key === 'm' || event.key === 'M') {
      event.preventDefault()
      const question = items[index]
      if (!question) return
      const row = rowRefs.current[index]
      const rect = row?.getBoundingClientRect()
      const menuWidth = 180
      const menuHeight = 90
      const x = rect ? Math.min(rect.left + 24, window.innerWidth - menuWidth) : 0
      const y = rect ? Math.min(rect.top + 24, window.innerHeight - menuHeight) : 0
      setRowMenu({ x, y, question })
      return
    }

    if (
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowRight'
    )
      return
    event.preventDefault()

    const now = Date.now()
    const cooldown = event.repeat ? NAV_REPEAT_COOLDOWN_MS : 0
    if (now - lastNavAt.current < cooldown) return
    lastNavAt.current = now

    if (event.key === 'ArrowDown') {
      if (index < items.length - 1) {
        focusRow(index + 1)
      } else if (result && query.page < result.totalPages) {
        pendingFocus.current = 'first'
        goToPage(query.page + 1)
      }
    }

    if (event.key === 'ArrowUp') {
      if (index > 0) {
        focusRow(index - 1)
      } else if (result && query.page > 1) {
        pendingFocus.current = 'last'
        goToPage(query.page - 1)
      }
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (!result || result.totalPages <= 0) return
      pendingFocus.current = 'first'
      const total = result.totalPages
      const nextPage =
        event.key === 'ArrowRight'
          ? query.page >= total
            ? 1
            : query.page + 1
          : query.page <= 1
            ? total
            : query.page - 1
      goToPage(nextPage)
    }
  }

  // Find course name by ID
  function getCourseName(courseId: number): string {
    const course = courses.find((c) => c.id === courseId)
    return course ? course.name : 'Unknown Course'
  }

  function updateColumnType(id: string, type: ColumnType): void {
    setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, type } : c)))
  }

  function addColumn(): void {
    setColumns((prev) => [...prev, { id: `col-${Date.now()}-${Math.random()}`, type: 'answer' }])
  }

  function removeColumn(id: string): void {
    setColumns((prev) => (prev.length <= 1 ? prev : prev.filter((c) => c.id !== id)))
  }

  function renderCell(type: ColumnType, question: Question): React.JSX.Element {
    switch (type) {
      case 'question':
        return <LatexText compact>{question.question}</LatexText>
      case 'course':
        return <LatexText>{getCourseName(question.courseId)}</LatexText>
      case 'source':
        return <LatexText>{question.source}</LatexText>
      case 'answer':
        return <LatexText compact>{question.answer}</LatexText>
      case 'history':
        return <LatexText compact>{question.history}</LatexText>
      case 'grade':
        return <span>{question.grade}</span>
      case 'createdAt':
        return <span>{new Date(question.createdAt).toLocaleString()}</span>
      case 'updatedAt':
        return <span>{new Date(question.updatedAt).toLocaleString()}</span>
    }
  }

  function renderColumnControl(column: Column): React.JSX.Element | null {
    const meta = COLUMN_META[column.type]

    switch (column.type) {
      case 'question':
        return (
          <input
            type="text"
            placeholder={meta.placeholder}
            className="input input--sheet"
            value={query.question ?? ''}
            onChange={(e) => changeFilter({ question: e.target.value || undefined })}
          />
        )
      case 'source':
        return (
          <input
            type="text"
            placeholder={meta.placeholder}
            className="input input--sheet"
            value={query.source ?? ''}
            onChange={(e) => changeFilter({ source: e.target.value || undefined })}
          />
        )
      case 'answer':
        return (
          <input
            type="text"
            placeholder={meta.placeholder}
            className="input input--sheet"
            value={query.answer ?? ''}
            onChange={(e) => changeFilter({ answer: e.target.value || undefined })}
          />
        )
      case 'history':
        return null
      case 'course':
        return (
          <CourseFilterCombobox
            courses={courses}
            courseId={query.courseId}
            onlyListed={!!query.courseOnList}
            onChange={(courseId) => changeFilter({ courseId })}
          />
        )
      case 'grade':
        return (
          <select
            className="input input--sheet"
            value={query.grade ?? ''}
            onChange={(e) =>
              changeFilter({
                grade: e.target.value === '' ? undefined : Number(e.target.value)
              })
            }
          >
            <option value="">Any</option>
            <option value="0">0</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
          </select>
        )
      case 'createdAt':
      case 'updatedAt': {
        const field = column.type
        return (
          <select
            className="input input--sheet"
            value={sortValueFor(field)}
            onChange={(e) => changeSort(field, e.target.value as SortDirection)}
          >
            <option value="desc">Decreasing</option>
            <option value="asc">Increasing</option>
            <option value="any">Any</option>
          </select>
        )
      }
    }
  }

  return (
    <div className="radial-bg page">
      <div className="questions-sheet-layout" ref={layoutRef}>
        <div className="questions-sheet-main">
          <div className="questions-sheet-toolbar">
            <button
              type="button"
              className="btn btn--text btn--icon"
              onClick={addColumn}
              aria-label="Ajouter une colonne"
              title="Ajouter une colonne"
            >
              <Plus size={16} />
            </button>
          </div>
          <div className="questions-table-wrap">
            <table className="questions-table questions-preview">
              <colgroup>
                {columns.map((col) => (
                  <col key={col.id} style={{ width: COLUMN_META[col.type].width }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col.id}>
                      <div className="questions-sheet-col-header">
                        <div className="questions-sheet-col-header-top">
                          <select
                            className="input input--sheet questions-sheet-col-type"
                            value={col.type}
                            onChange={(e) => updateColumnType(col.id, e.target.value as ColumnType)}
                            aria-label="Type de colonne"
                          >
                            {COLUMN_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {COLUMN_META[type].label}
                              </option>
                            ))}
                          </select>
                          {col.type === 'course' && (
                            <button
                              type="button"
                              className="btn btn--text btn--icon questions-sheet-col-remove"
                              onClick={() =>
                                changeFilter({
                                  courseOnList: query.courseOnList ? undefined : true
                                })
                              }
                              aria-label="Afficher seulement les cours de la liste"
                              aria-pressed={!!query.courseOnList}
                              title="Seulement les cours de la liste"
                            >
                              <Heart
                                size={14}
                                fill={query.courseOnList ? 'currentColor' : 'none'}
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn--text btn--icon questions-sheet-col-remove"
                            onClick={() => removeColumn(col.id)}
                            disabled={columns.length <= 1}
                            aria-label="Supprimer la colonne"
                            title="Supprimer la colonne"
                          >
                            <X size={14} />
                          </button>
                        </div>
                        {renderColumnControl(col)}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result?.items.map((question, index) => (
                  <tr
                    key={question.id}
                    ref={(el) => {
                      rowRefs.current[index] = el
                    }}
                    tabIndex={index === activeIndex ? 0 : -1}
                    onFocus={() => setActiveIndex(index)}
                    onKeyDown={(e) => handleRowKeyDown(e, index)}
                    onDoubleClick={() => openEditor(question)}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      setActiveIndex(index)
                      const menuWidth = 180
                      const menuHeight = 80
                      const x = Math.min(e.clientX, window.innerWidth - menuWidth)
                      const y = Math.min(e.clientY, window.innerHeight - menuHeight)
                      setRowMenu({ x, y, question })
                    }}
                  >
                    {columns.map((col) => (
                      <td key={col.id}>
                        <div className={`question-preview question-preview--${col.type}`}>
                          {renderCell(col.type, question)}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="questions-sheet-pagination">
            {/* pagination */}
            <button
              type="button"
              className="btn btn--text btn--icon"
              onClick={() => {
                if (!result || result.totalPages <= 0) return
                goToPage(query.page <= 1 ? result.totalPages : query.page - 1)
              }}
              disabled={!result || result.totalPages <= 0}
              aria-label="Page précédente"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              className="input questions-sheet-pagination-input"
              style={{ fontSize: 'var(--font-size-md)' }}
              type="number"
              min={1}
              max={Math.max(result?.totalPages ?? 1, 1)}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={commitPageInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitPageInput()
              }}
            />
            <button
              type="button"
              className="btn btn--text btn--icon"
              onClick={() => {
                if (!result || result.totalPages <= 0) return
                goToPage(query.page >= result.totalPages ? 1 : query.page + 1)
              }}
              disabled={!result || result.totalPages <= 0}
              aria-label="Page suivante"
            >
              <ChevronRight size={16} />
            </button>
            <span className="questions-sheet-pagination-status">
              {result ? `${result.page} / ${result.totalPages}` : '...'}
            </span>
          </div>
        </div>

        <div className="questions-sheet-resizer" onMouseDown={onMouseDown} />

        <aside
          className="questions-sheet-preview"
          style={{ width: previewWidth }}
          onDoubleClick={() => {
            if (activeQuestion !== null) openEditor(activeQuestion)
          }}
        >
          {activeQuestion ? (
            <QuestionCard
              courseName={getCourseName(activeQuestion.courseId)}
              source={activeQuestion.source}
              question={activeQuestion.question}
              answer={activeQuestion.answer}
              history={activeQuestion.history}
              showAnswer={true}
            />
          ) : (
            <div className="card" style={{ padding: 'var(--spacing-5)' }}>
              <span className="card-subtext">Aucune question sélectionnée</span>
            </div>
          )}
        </aside>
      </div>

      {editingQuestion && (
        <EditQuestionModal
          visible={editQuestionOpen}
          question={editingQuestion}
          onCancel={() => {
            const index = result?.items.findIndex((q) => q.id === editingQuestion.id) ?? -1

            setEditQuestionOpen(false)
            setEditingQuestion(null)
            if (index !== -1) focusRow(index)
          }}
          onFadeComplete={() => {
            restoreFocusId.current = editingQuestion.id
            setEditQuestionOpen(false)
            setEditingQuestion(null)
            setEditMessageOpen(true)
            setReloadKey((k) => k + 1)
          }}
        />
      )}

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

      <DeleteConfirmModal
        visible={deleteConfirmOpen}
        questionLabel={deletingQuestion?.question ?? ''}
        imageUrl={deletingImageUrl ?? undefined}
        imageLabel={deletingQuestion?.question}
        title="Supprimer la question ?"
        hint="Elle sera retirée de la révision après synchronisation."
        onCancel={() => {
          setDeleteConfirmOpen(false)
          setDeletingQuestion(null)
          setDeletingImageUrl(null)
        }}
        onConfirm={() => {
          void handleDelete()
        }}
      />

      {rowMenu && (
        <div
          className="questions-sheet-context-menu"
          style={{ top: rowMenu.y, left: rowMenu.x }}
          role="menu"
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            const items = menuItemRefs.current.filter((el): el is HTMLButtonElement => el !== null)
            const current = items.indexOf(document.activeElement as HTMLButtonElement)
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              const next = current < 0 ? 0 : (current + 1) % items.length
              items[next]?.focus()
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              const prev = current <= 0 ? items.length - 1 : current - 1
              items[prev]?.focus()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              setRowMenu(null)
            }
          }}
        >
          <button
            ref={(el) => {
              menuItemRefs.current[0] = el
            }}
            role="menuitem"
            onClick={() => {
              openEditor(rowMenu.question)
              setRowMenu(null)
            }}
          >
            Modifier
          </button>
          <button
            ref={(el) => {
              menuItemRefs.current[1] = el
            }}
            role="menuitem"
            onClick={() => {
              openDeleteConfirm(rowMenu.question)
              setRowMenu(null)
            }}
          >
            Supprimer
          </button>
        </div>
      )}
    </div>
  )
}

export default QuestionsSheet
