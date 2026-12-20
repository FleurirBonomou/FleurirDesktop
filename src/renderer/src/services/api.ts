import type { Course, ImagesQuery, ImagesSheet, NextQuestion, QuestionImage, QuestionInput, QuestionsQuery, QuestionsSheet, ReviewConfig } from '../../../shared/types'

export function getCourses(): Promise<Course[]> {
  return window.api.getCourses()
}

export function getReviewConfig(): Promise<ReviewConfig> {
  return window.api.getReviewConfig()
}

export function updateReviewConfig(patch: Partial<ReviewConfig>): Promise<ReviewConfig> {
  return window.api.updateReviewConfig(patch)
}

export function addCourseToList(courseId: number): Promise<void> {
  return window.api.addCourseToList(courseId)
}

export function editCourse(lastName: string, newName: string): Promise<void> {
  return window.api.editCourse(lastName, newName)
}

export function deleteCourse(id: number): Promise<{ id: number }> {
  return window.api.deleteCourse(id)
}

export function createCourse(name: string): Promise<{ id: number }> {
  return window.api.createCourse(name)
}

export function createQuestion(input: QuestionInput): Promise<{ id: number }> {
  return window.api.createQuestion(input)
}

export function getQuestions(query: QuestionsQuery): Promise<QuestionsSheet> {
  return window.api.getQuestions(query)
}

export function getNextQuestion(courseId?: number): Promise<NextQuestion> {
  return window.api.getNextQuestion(courseId)
}

export function answerQuestion(
  questionId: number,
  correct: boolean
): Promise<{ id: number; grade: number; askCount: number }> {
  return window.api.answerQuestion(questionId, correct)
}

export function updateQuestionFlag(
  publicId: string,
  flagged: boolean
): Promise<{ publicId: string }> {
  return window.api.updateQuestionFlag(publicId, flagged)
}

export function updateQuestion(
  publicId: string,
  input: Partial<QuestionInput> & { flagged?: boolean }
): Promise<{ publicId: string }> {
  return window.api.updateQuestion(publicId, input)
}

export function deleteQuestion(publicId: string): Promise<void> {
  return window.api.deleteQuestion(publicId)
}

export function getImages(query: ImagesQuery): Promise<ImagesSheet> {
  return window.api.getImages(query)
}

export function uploadImage(
  file: { name: string; type: string; data: ArrayBuffer | Uint8Array },
  label?: string
): Promise<QuestionImage> {
  return window.api.uploadImage(file, label)
}

export function getImageUrl(fileName: string): Promise<string> {
  return window.api.getImageUrl(fileName)
}

export function updateImage(publicId: string, label: string): Promise<{ publicId: string; label: string }> {
  return window.api.updateImage(publicId, label)
}

export function deleteImage(publicId: string): Promise<{ publicId: string }> {
  return window.api.deleteImage(publicId)
}
