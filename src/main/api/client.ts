import type {
  Course,
  ImagesQuery,
  ImagesSheet,
  NextQuestion,
  QuestionImage,
  QuestionInput,
  QuestionsQuery,
  QuestionsSheet,
  ReviewConfig
} from '../../shared/types'

const DEFAULT_SERVER_PORT = 8082

/** Port du serveur Fleurir : surchargeable via FLEURIR_SERVER_PORT (même
 *  mécanisme que server.ts), défaut 8082 pour la prod. */
function resolveServerPort(): number {
  const raw = process.env['FLEURIR_SERVER_PORT']
  const port = raw === undefined ? NaN : Number(raw)
  return Number.isInteger(port) && port > 0 ? port : DEFAULT_SERVER_PORT
}

const BASE_URL = `http://localhost:${resolveServerPort()}`

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`)

  if (!res.ok) {
    throw new Error(`GET ${path} failed: ${res.status}`)
  }

  const body = await res.json()

  if (!body.ok) {
    throw new Error(`Server error: ${body.message}`)
  }

  return body.data
}

async function post<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: payload })
  })

  if (!res.ok) {
    throw new Error(`POST ${path} failed: ${res.status}`)
  }
  const body = await res.json()

  if (!body.ok) {
    throw new Error(`Server error: ${body.message}`)
  }

  return body.data
}

async function patch<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: payload })
  })

  if (!res.ok) {
    throw new Error(`PATCH ${path} failed: ${res.status}`)
  }
  const body = await res.json()

  if (!body.ok) {
    throw new Error(`Server error: ${body.message}`)
  }

  return body.data
}

async function del<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: payload })
  })

  if (!res.ok) {
    throw new Error(`DELETE ${path} failed: ${res.status}`)
  }
  const body = await res.json()

  if (!body.ok) {
    throw new Error(`Server error: ${body.message}`)
  }

  return body.data
}

export async function getImages(query: ImagesQuery): Promise<ImagesSheet> {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortBy: query.sortBy,
    sortDir: query.sortDir
  })

  const search = query.search?.trim()
  if (search) {
    params.set('search', search)
  }

  return get<ImagesSheet>(`/image?${params.toString()}`)
}

export async function uploadImage(
  file: { name: string; type: string; data: Uint8Array },
  label?: string
): Promise<QuestionImage> {
  const form = new FormData()
  form.append('file', new Blob([file.data as unknown as BlobPart], { type: file.type }), file.name)
  const trimmedLabel = label?.trim()
  if (trimmedLabel) {
    form.append('label', trimmedLabel)
  }
  const res = await fetch(`${BASE_URL}/image`, { method: 'POST', body: form })

  if (!res.ok) {
    throw new Error(`POST /image failed: ${res.status}`)
  }
  const body = await res.json()

  if (!body.ok) {
    throw new Error(`Server error: ${body.message}`)
  }

  return body.data
}

export function getImageUrl(fileName: string): string {
  return `${BASE_URL}/media/questions/${encodeURIComponent(fileName)}`
}

export async function updateImage(publicId: string, label: string): Promise<{ publicId: string; label: string }> {
  return post<{ publicId: string; label: string }>('/image/update', { publicId, label })
}

export async function deleteImage(publicId: string): Promise<{ publicId: string }> {
  return del<{ publicId: string }>('/image/delete', { publicId })
}

export function fetchQuestions(query: QuestionsQuery): Promise<QuestionsSheet> {  
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
    sortBy: query.sortBy,
    sortDir: query.sortDir
  })

  if (query.courseId !== undefined) {
    params.set('courseId', String(query.courseId))
  }

  if (query.grade !== undefined) {
    params.set('grade', String(query.grade))
  }

  if (query.courseOnList) {
    params.set('courseOnList', 'true')
  }

  const search = query.search?.trim()
  if (search) {
    params.set('search', search)
  }

  const question = query.question?.trim()
  if (question) {
    params.set('question', question)
  }

  const source = query.source?.trim()
  if (source) {
    params.set('source', source)
  }

  const answer = query.answer?.trim()
  if (answer) {
    params.set('answer', answer)
  }

  return get<QuestionsSheet>(`/question/list?${params.toString()}`)
}

export function fetchCourses(): Promise<Course[]> {
  return get<Course[]>('/course/get')
}

export function createCourse(name: string): Promise<{ id: number }> {
  return post<{ id: number }>('/course/create', { name })
}

export function addCourseToList(courseId: number): Promise<void> {
  return post<void>('/course/addToList', { id: courseId })
}

export function deleteCourse(id: number): Promise<{ id: number }> {
  return del<{ id: number }>('/course/delete', { id })
}

export function fetchReviewConfig(): Promise<ReviewConfig> {
  return get<ReviewConfig>('/review/config')
}

/** Merge-patch partiel : seuls les champs présents sont appliqués (RFC 7396). */
export function updateReviewConfig(configPatch: Partial<ReviewConfig>): Promise<ReviewConfig> {
  return patch<ReviewConfig>('/review/config', configPatch)
}

export function createQuestion(input: QuestionInput): Promise<{ id: number }> {
  return post<{ id: number }>('/question/create', input)
}

export function editCourse(lastName: string, newName: string): Promise<void> {
  return patch<void>('/course/updateName', { lastName, newName })
}

/** Prochaine question (tirage côté serveur) + stats du jour ; question null
 *  quand il n'y en a aucune. */
export function fetchNextQuestion(courseId?: number): Promise<NextQuestion> {
  const query = courseId === undefined ? '' : `?courseId=${courseId}`
  return get<NextQuestion>(`/question/next${query}`)
}

/** Bascule le flag (marquer/démarquer) d'une question, identifiée par son
 *  publicId (uuid). Le serveur ne met à jour que le champ flagged. */
export function updateQuestionFlag(
  publicId: string,
  flagged: boolean
): Promise<{ publicId: string }> {
  return post<{ publicId: string }>('/question/update', { publicId, flagged })
}

/** Met à jour le contenu d'une question (question, source, history, answer,
 *  courseId, flagged), identifiée par son publicId (uuid). Le serveur ignore
 *  le champ `type` (non modifiable). */
export function updateQuestion(
  publicId: string,
  input: Partial<QuestionInput> & { flagged?: boolean }
): Promise<{ publicId: string }> {
  return post<{ publicId: string }>('/question/update', { publicId, ...input })
}

/** Supprime (soft delete) une question, identifiée par son publicId (uuid).
 *  Le serveur est idempotent (déjà supprimée → ok). */
export function deleteQuestion(publicId: string): Promise<void> {
  return post<{ deleted: true }>('/question/delete', { publicId }).then(() => undefined)
}

/** Enregistre le résultat d'une réponse : le serveur recalcule la grade,
 *  l'historique de pose et le dernier verdict de la question. */
export function answerQuestion(
  questionId: number,
  correct: boolean
): Promise<{ id: number; grade: number; askCount: number }> {
  return post<{ id: number; grade: number; askCount: number }>('/question/answer', {
    questionId,
    correct,
    eventId: crypto.randomUUID(),
    answeredAt: new Date(),
    device: 'desktop'
  })
}
