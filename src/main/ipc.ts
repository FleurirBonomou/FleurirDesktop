import { ipcMain } from 'electron'
import {
  getCourses,
  createCourse,
  deleteCourse,
  createQuestion,
  getNextQuestion,
  addCourseToList,
  answerQuestion,
  updateQuestionFlag,
  updateQuestion,
  deleteQuestion,
  getReviewConfig,
  updateReviewConfig,
  editCourse,
  getQuestions,
  getImages,
  uploadImage,
  getImageUrl,
  updateImage,
  deleteImage
} from './api'
import type { ImagesQuery, QuestionInput, QuestionsQuery, ReviewConfig } from '../shared/types'

export function registerIpcHandlers(): void {
  ipcMain.handle('api:getCourses', () => getCourses())
  ipcMain.handle('api:addCourseToList', (_event, courseId: number) => addCourseToList(courseId))
  ipcMain.handle('api:createCourse', (_event, name: string) => createCourse(name))
  ipcMain.handle('api:deleteCourse', (_event, id: number) => deleteCourse(id))
  ipcMain.handle('api:editCourse', (_event, lastName: string, newName: string) =>
    editCourse(lastName, newName)
  )
  ipcMain.handle('api:getQuestions', (_event, query: QuestionsQuery) => getQuestions(query))
  ipcMain.handle('api:createQuestion', (_event, input: QuestionInput) => createQuestion(input))
  ipcMain.handle('api:getNextQuestion', (_event, courseId?: number) => getNextQuestion(courseId))
  ipcMain.handle('api:getReviewConfig', () => getReviewConfig())
  ipcMain.handle('api:updateReviewConfig', (_event, patch: Partial<ReviewConfig>) =>
    updateReviewConfig(patch)
  )
  ipcMain.handle('api:answerQuestion', (_event, questionId: number, correct: boolean) =>
    answerQuestion(questionId, correct)
  )
  ipcMain.handle('api:updateQuestionFlag', (_event, publicId: string, flagged: boolean) =>
    updateQuestionFlag(publicId, flagged)
  )
  ipcMain.handle(
    'api:updateQuestion',
    (_event, publicId: string, input: Partial<QuestionInput> & { flagged?: boolean }) =>
      updateQuestion(publicId, input)
  )
  ipcMain.handle('api:deleteQuestion', (_event, publicId: string) => deleteQuestion(publicId))
  ipcMain.handle('api:getImages', (_event, query: ImagesQuery) => getImages(query))
  ipcMain.handle(
    'api:uploadImage',
    (_event, file: { name: string; type: string; data: Uint8Array }, label?: string) =>
      uploadImage(file, label)
  )
  ipcMain.handle('api:getImageUrl', (_event, fileName: string) => getImageUrl(fileName))
  ipcMain.handle('api:updateImage', (_event, publicId: string, label: string) => updateImage(publicId, label))
  ipcMain.handle('api:deleteImage', (_event, publicId: string) => deleteImage(publicId))
}
