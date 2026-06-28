// API client
import axios from 'axios'
import { getAccessToken } from './supabase'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const api = axios.create({ baseURL: API_BASE })

// Auto-attach JWT to every request
api.interceptors.request.use(async (config) => {
  const token = await getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Documents ────────────────────────────────────────────────
export const uploadDocument = (formData: FormData) =>
  api.post('/api/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })

export const listDocuments = () => api.get('/api/documents/')

export const deleteDocument = (docId: string) =>
  api.delete(`/api/documents/${docId}`)

// ─── Galaxy / Concepts ────────────────────────────────────────
export const getGalaxyData = (docId: string) =>
  api.get(`/api/concepts/galaxy/${docId}`)

export const getConcept = (conceptId: string) =>
  api.get(`/api/concepts/${conceptId}`)

export const explainConcept = (conceptId: string) =>
  api.post(`/api/concepts/${conceptId}/explain`)

export const getLearningPath = (docId: string) =>
  api.get(`/api/concepts/learning-path/${docId}`)

// ─── Resources ────────────────────────────────────────────────
export const getConceptResources = (conceptId: string) =>
  api.get(`/api/resources/concept/${conceptId}`)

// ─── Quiz ──────────────────────────────────────────────────────
export const generateQuiz = (payload: {
  document_id: string
  difficulty: string
  quiz_type: string
  num_questions: number
}) => api.post('/api/quiz/generate', payload)

export const getQuiz = (quizId: string) => api.get(`/api/quiz/${quizId}`)

export const submitQuiz = (payload: {
  quiz_id: string
  answers: { question_id: string; answer: string }[]
  time_taken_seconds: number
}) => api.post('/api/quiz/submit', payload)

export const getQuizResults = (docId: string) =>
  api.get(`/api/quiz/results/${docId}`)

// ─── Chat ─────────────────────────────────────────────────────
export const sendMessage = (payload: {
  document_id: string
  message: string
  session_id?: string
}) => api.post('/api/chat/message', payload)

export const getChatHistory = (docId: string, sessionId?: string) =>
  api.get(`/api/chat/history/${docId}`, { params: { session_id: sessionId } })

export const getSuggestedQuestions = (docId: string) =>
  api.get(`/api/chat/suggested/${docId}`)

// ─── Progress ─────────────────────────────────────────────────
export const getProgress = (docId: string) =>
  api.get(`/api/progress/${docId}`)

export const updateProgress = (payload: {
  concept_id: string
  document_id: string
  status: string
}) => api.post('/api/progress/update', payload)

export const getProgressOverview = () => api.get('/api/progress/overview')

// ─── Misconceptions ──────────────────────────────────────────
export const getMisconceptions = (docId: string) =>
  api.get(`/api/misconceptions/${docId}`)

export const resolveMisconception = (id: string) =>
  api.post(`/api/misconceptions/${id}/resolve`)

export default api
