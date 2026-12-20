/* ---------- Imports ---------- */

import CourseCard from '@renderer/components/CourseCard'
import NewCourseCard from '@renderer/components/NewCourseCard'
import {
  getCourses,
  deleteCourse,
  createCourse,
  addCourseToList,
  editCourse
} from '@renderer/services/api'
import { useReviewConfig } from '@renderer/hooks/useReviewConfig'
import { useEffect, useState, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import type { Course } from '../../../shared/types'
import { Plus } from 'lucide-react'
import { patchReviewConfig } from '@renderer/lib/reviewConfig'

function Courses(): React.JSX.Element {
  /* ---------- States and references ---------- */

  type CourseListFilter = 'all' | 'inList' | 'notInList'

  // courses : loaded from the server
  const [courses, setCourses] = useState<Course[]>([])

  // loading : true until first loading is not finished
  const [loading, setLoading] = useState(true)

  // search : text written in the input
  const [search, setSearch] = useState('')

  // creating : true when "New card" is open
  const [creating, setCreating] = useState(false)

  // filter : filter courses by list
  const [filter, setFilter] = useState<CourseListFilter>('all')

  // searchRef : focus, keyboard navigation
  const searchRef = useRef<HTMLInputElement>(null)

  // only used to animate the card deleted
  const cardRefs = useRef<Array<HTMLDivElement | null>>([])

  // ref on the add button
  const buttonRef = useRef<HTMLButtonElement>(null)

  // contains .course-list, used to measure animations FLIP
  const listRef = useRef<HTMLDivElement>(null)

  const navigate = useNavigate()

  const config = useReviewConfig()

  const FILTER_OPTIONS: Array<{ value: CourseListFilter; label: string }> = [
    { value: 'all', label: 'Tous' },
    { value: 'inList', label: 'Liste' },
    { value: 'notInList', label: 'Hors liste' }
  ]

  /* ---------- Derivated data ---------- */

  /* useMemo : filtered is reruned only when courses or search changed
  Warning : need to be declared before handlers use them*/
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return courses.filter((course) => {
      const matchesSearch = course.name.toLowerCase().includes(q)
      const matchesFilter =
        filter === 'all' ||
        (filter === 'inList' && course.inList) ||
        (filter === 'notInList' && !course.inList)
      return matchesSearch && matchesFilter
    })
  }, [courses, search, filter])

  /* ---------- Effects ---------- */

  // Gives focus to searchRef when opening the page
  useEffect(() => {
    searchRef.current?.focus()
  }, [])

  // Loads courses then stop loader
  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch((error) => console.error('Impossible to load courses', error))
      .finally(() => setLoading(false))
  }, [])

  /* ---------- Helpers FLIP animation ---------- */

  /* FLIP (First, last, invert, play)
  Read the position of every cards before any changes (First)
  Apply the changes (Last)
  Each card is moved from its original position (Invert)
  To its final position (Play) 
  */

  // Get the "top" of every child elements from the list (First)
  const measureTops = (): number[] =>
    Array.from(listRef.current?.children ?? []).map(
      (el) => (el as HTMLElement).getBoundingClientRect().top
    )

  /* Animate every card from its original position to its new position
   */
  const playFlip = (first: number[], oldIndex: (i: number) => number): void => {
    Array.from(listRef.current?.children ?? []).forEach((el, i) => {
      const card = el as HTMLElement
      const old = first[oldIndex(i)]
      if (old === undefined) return // carte sans position d'avant (ex. celle qu'on vient de créer)
      const last = card.getBoundingClientRect().top
      const delta = old - last
      if (delta === 0) return // la carte n'a pas bougé
      card.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], {
        duration: 250,
        easing: 'ease-out'
      })
    })
  }

  /* ---------- Event handling ---------- */

  // Open New Course card
  const startCreate = (): void => {
    const first = measureTops()
    setCreating(true)
    // un frame : le temps que React insère la nouvelle carte dans le DOM
    requestAnimationFrame(() => playFlip(first, (i) => i - 1))
  }

  // Creates new card then reload the list
  const handleCreate = async (name: string): Promise<void> => {
    try {
      await createCourse(name)
      const updated = await getCourses()
      setCourses(updated)
    } catch (error) {
      console.error('Impossible to create course', error)
    } finally {
      setCreating(false)
      searchRef.current?.focus()
    }
  }

  const handleAddToList = async (courseId: number): Promise<void> => {
    try {
      const wasInList = courses.find((course) => course.id === courseId)?.inList ?? false
      await addCourseToList(courseId)
      const updated = await getCourses()
      setCourses(updated)
      // If the last course on the list in removed, the setting 'useList' is removed
      if (wasInList && config?.useList && !updated.some((course) => course.inList)) {
        await patchReviewConfig({ useList: false })
      }
    } catch (error) {
      console.error('Impossible to add course to list', error)
    }
  }

  const handleAddQuestion = (courseId: number): void => {
    navigate(`/new-question?course=${courseId}`)
  }

  // Open sheet
  const handleOpenSheet = (courseId: number): void => {
    navigate(`/questions-sheet?courseId=${courseId}`)
  }


  const handleEditCourse = async (lastName: string, newName: string): Promise<void> => {
    try {
      await editCourse(lastName, newName)
      const updated = await getCourses()
      setCourses(updated)
    } catch (error) {
      console.error('Impossible to edit course', error)
    }
  }

  // Close 'New course card'
  // The 'New course card' slice to the top (100ms), then FLIP
  const handleCancel = (): void => {
    const first = measureTops()
    const newCard = listRef.current?.children[0] as HTMLElement | undefined
    newCard?.animate(
      [
        { transform: 'translateY(0)', opacity: 1 },
        { transform: 'translateY(-24px)', opacity: 0 }
      ],
      { duration: 100, easing: 'ease-in', fill: 'forwards' }
    )
    setTimeout(() => {
      setCreating(false)
      requestAnimationFrame(() => playFlip(first, (i) => i + 1))
      searchRef.current?.focus()
    }, 100)
  }

  /* Delete a course
  1 : deleted card scaled down 1 -> 0 during the DELETE request
  2 : then the card is removed and there is a FLIP
  */
  const handleDelete = async (id: number): Promise<void> => {
    const index = filtered.findIndex((course) => course.id === id)
    const card = cardRefs.current[index]
    const first = measureTops()

    const anim = card?.animate(
      [
        { transform: 'scale(1)', opacity: 1 },
        { transform: 'scale(0)', opacity: 0 }
      ],
      { duration: 200, easing: 'ease-in', fill: 'forwards' }
    )

    try {
      const updatedPromise = deleteCourse(id).then(() => getCourses())
      // Waiting for the end of both the animation and the updated list
      await Promise.all([updatedPromise, anim?.finished])
      const updated = await updatedPromise
      flushSync(() => setCourses(updated))
      playFlip(first, (i) => (i >= index ? i + 1 : i))
    } catch (error) {
      card?.animate(
        [
          { transform: 'scale(0)', opacity: 0 },
          { transform: 'scale(1)', opacity: 1 }
        ],
        { duration: 150, easing: 'ease-out' }
      )
      console.error('Impossible de supprimer le cours', error)
    } finally {
      searchRef.current?.focus()
    }
  }

  /* Keyboard navigation
  Up and Down keys moves the focus
  Wrap-around
  */
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const target = event.target as HTMLElement
    const isTextField = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA'
    const isSearchFocus = target === searchRef.current
    if (isTextField && !(isSearchFocus && (event.key === 'ArrowDown' || event.key === 'ArrowUp')))
      return // don't navigate when typing in an input
    event.preventDefault()

    const targets = [
      searchRef.current,
      ...Array.from(listRef.current?.querySelectorAll('.card') ?? [])
    ].filter((el): el is HTMLElement => el !== null)

    // If focus is on a button inside a card, navigation is from the current card
    let currentIndex = targets.indexOf(document.activeElement as HTMLElement)
    if (currentIndex === -1) {
      const card = document.activeElement?.closest('.card')
      currentIndex = card ? targets.indexOf(card as HTMLElement) : -1
    }
    if (currentIndex === -1) return

    if (event.ctrlKey && event.key === 'n') {
      startCreate()
      return
    }

    if (event.ctrlKey && event.key === 'l') {
      searchRef.current?.focus()
      return
    }

    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    const nextIndex = (currentIndex + step + targets.length) % targets.length
    targets[nextIndex]?.focus()
  }

  /* ---------- Rendering ---------- */
  return (
    <div className="radial-bg page" onKeyDown={handleKeyDown}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--spacing-1)',
            background: 'var(--md-sys-color-surface-variant)',
            padding: 'var(--spacing-1)',
            borderRadius: 'var(--spacing-3)'
          }}
        >
          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`btn btn--sm ${filter === option.value ? 'btn--filled' : 'btn--text'}`}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <input
          ref={searchRef}
          className="input"
          type="text"
          placeholder="Rechercher un cours"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ flex: 1 }}
        />
        <button type="button" ref={buttonRef} className="btn btn--fab" onClick={startCreate}>
          <Plus size={50} />
        </button>
      </span>
      <div ref={listRef} className="course-list">
        {creating && <NewCourseCard onConfirm={handleCreate} onCancel={handleCancel} />}
        {loading ? (
          <p>Chargement...</p>
        ) : courses.length === 0 ? (
          <p className="course-empty">{"Il n'y a pas encore de cours"}</p>
        ) : filtered.length === 0 ? (
          <p className="">Aucun cours ne correspond à la recherche</p>
        ) : (
          filtered.map((course, index) => (
            <CourseCard
              key={course.id}
              cardRef={(el) => {
                cardRefs.current[index] = el
              }}
              name={course.name}
              questionCount={course.questionCount}
              lastQuestion={
                course.lastQuestionDate
                  ? new Date(course.lastQuestionDate).toLocaleDateString('fr-FR')
                  : '-'
              }
              onDelete={() => handleDelete(course.id)}
              onAdd={() => handleAddQuestion(course.id)}
              onAddToList={() => handleAddToList(course.id)}
              onEdit={(newName) => handleEditCourse(course.name, newName)}
              onSheet={() => handleOpenSheet(course.id)}
              inList={course.inList}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default Courses
