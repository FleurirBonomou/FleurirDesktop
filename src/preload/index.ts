import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { ImagesQuery, QuestionInput, QuestionsQuery, ReviewConfig } from '../shared/types'

const api = {
  getCourses: () => ipcRenderer.invoke('api:getCourses'),
  createCourse: (name: string) => ipcRenderer.invoke('api:createCourse', name),
  deleteCourse: (id: number) => ipcRenderer.invoke('api:deleteCourse', id),
  createQuestion: (input: QuestionInput) => ipcRenderer.invoke('api:createQuestion', input),
  getNextQuestion: (courseId?: number) => ipcRenderer.invoke('api:getNextQuestion', courseId),
  getReviewConfig: () => ipcRenderer.invoke('api:getReviewConfig'),
  updateReviewConfig: (patch: Partial<ReviewConfig>) =>
    ipcRenderer.invoke('api:updateReviewConfig', patch),
  answerQuestion: (questionId: number, correct: boolean) =>
    ipcRenderer.invoke('api:answerQuestion', questionId, correct),
  addCourseToList: (courseId?: number) => ipcRenderer.invoke('api:addCourseToList', courseId),
  editCourse: (lastName: string, newName: string) =>
    ipcRenderer.invoke('api:editCourse', lastName, newName),
  updateQuestionFlag: (publicId: string, flagged: boolean) =>
    ipcRenderer.invoke('api:updateQuestionFlag', publicId, flagged),
  updateQuestion: (publicId: string, input: Partial<QuestionInput> & { flagged?: boolean }) =>
    ipcRenderer.invoke('api:updateQuestion', publicId, input),
  deleteQuestion: (publicId: string) => ipcRenderer.invoke('api:deleteQuestion', publicId),
  getQuestions: (query: QuestionsQuery) => ipcRenderer.invoke('api:getQuestions', query),
  getImages: (query: ImagesQuery) => ipcRenderer.invoke('api:getImages', query),
  uploadImage: (file: { name: string; type: string; data: ArrayBuffer | Uint8Array }, label?: string) =>
    ipcRenderer.invoke('api:uploadImage', file, label),
  getImageUrl: (fileName: string) => ipcRenderer.invoke('api:getImageUrl', fileName),
  updateImage: (publicId: string, label: string) => ipcRenderer.invoke('api:updateImage', publicId, label),
  deleteImage: (publicId: string) => ipcRenderer.invoke('api:deleteImage', publicId)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
