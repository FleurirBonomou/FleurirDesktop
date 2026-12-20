import { ElectronAPI } from '@electron-toolkit/preload'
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
} from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      getCourses: () => Promise<Course[]>
      createCourse: (name: string) => Promise<{ id: number }>
      deleteCourse: (id: number) => Promise<{ id: number }>
      createQuestion: (input: QuestionInput) => Promise<{ id: number }>
      getQuestions: (query: QuestionsQuery) => Promise<QuestionsSheet>
      getNextQuestion: (courseId?: number) => Promise<NextQuestion>
      getReviewConfig: () => Promise<ReviewConfig>
      updateReviewConfig: (patch: Partial<ReviewConfig>) => Promise<ReviewConfig>
      addCourseToList: (courseId?: number) => Promise<void>
      editCourse: (lastName: string, newName: string) => Promise<void>
      answerQuestion: (
        questionId: number,
        correct: boolean
      ) => Promise<{ id: number; grade: number; askCount: number }>
      updateQuestionFlag: (publicId: string, flagged: boolean) => Promise<{ publicId: string }>
      updateQuestion: (
        publicId: string,
        input: Partial<QuestionInput> & { flagged?: boolean }
      ) => Promise<{ publicId: string }>
      deleteQuestion: (publicId: string) => Promise<void>
      getImages: (query: ImagesQuery) => Promise<ImagesSheet>
      uploadImage: (file: { name: string; type: string; data: ArrayBuffer | Uint8Array }, label?: string) => Promise<QuestionImage>
      getImageUrl: (fileName: string) => Promise<string>
      updateImage: (publicId: string, label: string) => Promise<{ publicId: string; label: string }>
      deleteImage: (publicId: string) => Promise<{ publicId: string }>
    }
  }
}
