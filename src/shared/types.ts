import type { QuestionType } from './question-types'

export interface Course {
  id: number
  name: string
  questionCount: number
  lastQuestionDate: string
  inList: boolean
}

export interface QuestionImage {
  id: number
  publicId: string
  fileName: string
  label: string | null
  sizeBytes: number
  createdAt: string
  usageCount?: number
}

export interface Question {
  id: number
  publicId: string
  question: string
  source: string
  answer: string
  history: string
  type: QuestionType
  grade: number
  courseId: number
  createdAt: string
  updatedAt: string
  lastAskedAt: string | null
  askCount: number
  lastCorrect: boolean | null
  flagged: boolean
  imageId: number | null
  imageFileName: string | null
}

export type SortField = 'grade' | 'createdAt' | 'updatedAt'
export type ImageSortField = 'createdAt' | 'fileName' | 'sizeBytes'
export type SortDirection = 'asc' | 'desc' | 'any'

export interface ImagesQuery {
  page: number
  pageSize: number
  search?: string
  sortBy: ImageSortField
  sortDir: Exclude<SortDirection, 'any'>
}

export interface ImagesSheet {
  items: QuestionImage[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface QuestionsQuery {
  page: number
  pageSize: number
  courseId?: number
  search?: string
  question?: string
  source?: string
  answer?: string
  grade?: number
  courseOnList?: boolean
  sortBy: SortField
  sortDir: SortDirection
}

export interface QuestionsSheet {
  items: Question[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface QuestionInput {
  courseId: number
  question: string
  source: string
  type: QuestionType
  answer: string
  history: string
  imageId?: number | null
}

/** Statistiques journalières de révision (table `date` côté serveur). */
export interface QuestionStats {
  answeredCount: number
  correctCount: number
  /** Objectif de questions à réviser par jour (réglage review_config). */
  dailyQuestionGoal: number
}

/** Réponse de /question/next : la question à poser, et les stats du jour. */
export interface NextQuestion {
  question: Question | null
  stats: QuestionStats
}

/** Réglages du tirage de questions (review_config côté serveur). */
export interface ReviewConfig {
  neverAskedAgeDays: number
  recencyUnitHours: number
  failureBonus: number
  weightGrade0: number
  weightGrade1: number
  weightGrade2: number
  weightGrade3: number
  wrongResetGrade: number
  maxGrade: number
  dailyQuestionGoal: number
  /** Si true, le tirage n'utilise que les questions des cours marqués inList. */
  useList: boolean
}
