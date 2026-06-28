// TypeScript Types for AI Knowledge Galaxy

export interface User {
  id: string
  email: string
  full_name?: string
  avatar_url?: string
  total_documents: number
  total_concepts: number
  total_quizzes: number
  streak_days: number
}

export interface Document {
  id: string
  user_id: string
  title: string
  file_name: string
  file_size: number
  status: 'processing' | 'ready' | 'error'
  page_count?: number
  word_count?: number
  error_message?: string
  created_at: string
  updated_at: string
}

export interface Concept {
  id: string
  document_id: string
  name: string
  short_description: string
  detailed_explanation?: string
  examples?: string[]
  real_world_uses?: string[]
  importance_score: number
  cluster_group?: string
  position_x: number
  position_y: number
  position_z: number
  color: string
  size: number
  planet_type: 'giant' | 'standard' | 'moon' | 'dwarf'
  mastery_status: 'not_started' | 'learning' | 'weak' | 'mastered'
  time_spent?: number
  quiz_score?: number
}

export interface Relationship {
  id: string
  source_concept_id: string
  target_concept_id: string
  relationship_type: 'depends_on' | 'related_to' | 'part_of' | 'prerequisite_of' | 'leads_to' | 'contrasts_with'
  strength: number
  description?: string
}

export interface GalaxyData {
  concepts: Concept[]
  relationships: Relationship[]
}

export interface QuizQuestion {
  id: string
  type: 'mcq' | 'short_answer' | 'viva'
  question: string
  options?: string[]
  correct_answer: string
  explanation?: string
  concept?: string
  difficulty: 'easy' | 'medium' | 'hard'
  points: number
}

export interface Quiz {
  id: string
  document_id: string
  title: string
  difficulty: 'easy' | 'medium' | 'hard'
  quiz_type: 'mcq' | 'short_answer' | 'viva' | 'mixed'
  questions: QuizQuestion[]
  total_questions: number
  time_limit_minutes: number
  created_at: string
}

export interface QuizAnswer {
  question_id: string
  answer: string
}

export interface GradedAnswer {
  question_id: string
  question: string
  user_answer: string
  correct_answer: string
  is_correct: boolean
  explanation?: string
  concept?: string
}

export interface QuizResult {
  result_id: string
  score: number
  total: number
  percentage: number
  grade: string
  weak_areas: string[]
  strong_areas: string[]
  improvement_suggestions: string
  graded_answers: GradedAnswer[]
  misconceptions: Misconception[]
}

export interface Misconception {
  id?: string
  question: string
  user_answer: string
  correct_answer: string
  concept: string
  misconception_type: 'incorrect' | 'partial' | 'common_error' | 'confusion'
  severity: 'low' | 'medium' | 'high'
  why_wrong: string
  correct_explanation: string
  suggested_topics: string[]
  encouraging_message?: string
  is_resolved?: boolean
}

export interface ChatMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  sources?: { name: string; similarity: number }[]
  created_at?: string
}

export interface LearningResource {
  id?: string
  resource_type: 'youtube' | 'article' | 'course' | 'documentation' | 'research_paper' | 'interactive'
  title: string
  description: string
  url: string
  thumbnail_url?: string
  platform: string
  author?: string
  duration?: string
  difficulty_level: 'beginner' | 'intermediate' | 'advanced'
  is_free: boolean
}

export interface LearningProgress {
  concept_id: string
  status: 'not_started' | 'learning' | 'weak' | 'mastered'
  time_spent_seconds: number
  views_count: number
  quiz_best_score: number
  last_studied?: string
  concepts?: { name: string; short_description: string; importance_score: number }
}

export interface ProgressStats {
  total_concepts: number
  mastered: number
  learning: number
  weak: number
  not_started: number
  completion_percentage: number
}

export interface LearningPathItem {
  order: number
  concept_name: string
  reason: string
  estimated_time_minutes: number
  milestone: string
}

export interface LearningPath {
  learning_path: LearningPathItem[]
  total_estimated_hours: number
  learning_objectives: string[]
}
