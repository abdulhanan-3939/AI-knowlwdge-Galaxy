// Quiz Page — AI Quiz Generator + Misconception Detection
import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Brain, Trophy, Clock, CheckCircle2, XCircle,
  AlertTriangle, Lightbulb, ChevronRight, Loader, Star,
  Target, BarChart2, RefreshCw, ArrowRight
} from 'lucide-react'
import { generateQuiz, submitQuiz } from '../lib/api'
import type { Quiz, QuizQuestion, QuizResult, QuizAnswer } from '../types'
import toast from 'react-hot-toast'

export default function QuizPage() {
  const { docId } = useParams<{ docId: string }>()
  const navigate = useNavigate()
  const [phase, setPhase] = useState<'setup' | 'quiz' | 'results'>('setup')
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [result, setResult] = useState<QuizResult | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [currentQ, setCurrentQ] = useState(0)
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const [startTime, setStartTime] = useState<number>(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  // Settings
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [quizType, setQuizType] = useState<'mcq' | 'short_answer' | 'viva' | 'mixed'>('mcq')
  const [numQuestions, setNumQuestions] = useState(10)

  useEffect(() => {
    return () => clearInterval(timerRef.current)
  }, [])

  const handleGenerate = async () => {
    setLoading(true)
    try {
      const res = await generateQuiz({ document_id: docId!, difficulty, quiz_type: quizType, num_questions: numQuestions })
      setQuiz(res.data.quiz)
      setTimeLeft(res.data.quiz.time_limit_minutes * 60)
      setCurrentQ(0)
      setAnswers({})
      setPhase('quiz')
      setStartTime(Date.now())

      // Start timer
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(timerRef.current!); void handleSubmitAsync(); return 0 }
          return t - 1
        })
      }, 1000)
    } catch {
      toast.error('Failed to generate quiz')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!quiz) return
    if (timerRef.current) clearInterval(timerRef.current)
    setSubmitting(true)

    const quizAnswers: QuizAnswer[] = quiz.questions.map(q => ({
      question_id: q.id,
      answer: answers[q.id] || ''
    }))

    try {
      const res = await submitQuiz({
        quiz_id: quiz.id,
        answers: quizAnswers,
        time_taken_seconds: Math.round((Date.now() - startTime) / 1000)
      })
      setResult(res.data)
      setPhase('results')
    } catch {
      toast.error('Failed to submit quiz')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitAsync = handleSubmit

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`

  const currentQuestion = quiz?.questions[currentQ]

  if (phase === 'setup') return <QuizSetup
    difficulty={difficulty} setDifficulty={setDifficulty}
    quizType={quizType} setQuizType={setQuizType}
    numQuestions={numQuestions} setNumQuestions={setNumQuestions}
    loading={loading} onGenerate={handleGenerate} onBack={() => navigate(`/galaxy/${docId}`)}
  />

  if (phase === 'results' && result) return <QuizResults result={result} onRetry={() => setPhase('setup')} onBack={() => navigate(`/galaxy/${docId}`)} />

  if (!quiz || !currentQuestion) return null

  const progress = ((currentQ + 1) / quiz.questions.length) * 100
  const timeWarning = timeLeft < 60

  return (
    <div className="min-h-screen bg-space-bg px-4 py-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => { if (timerRef.current) clearInterval(timerRef.current); navigate(`/galaxy/${docId}`) }}
            className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-all">
            <ArrowLeft size={18} />
          </button>
          <div className="text-center">
            <h1 className="font-display font-bold text-white text-lg">{quiz.title}</h1>
            <p className="text-white/40 text-sm">Question {currentQ + 1} of {quiz.questions.length}</p>
          </div>
          <div className={`flex items-center gap-2 font-mono text-lg font-bold ${timeWarning ? 'text-space-pink animate-pulse' : 'text-space-blue'}`}>
            <Clock size={16} />
            {formatTime(timeLeft)}
          </div>
        </div>

        {/* Progress bar */}
        <div className="progress-bar mb-8">
          <motion.div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        {/* Question card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQ}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="glass-card p-8 mb-6"
          >
            {/* Difficulty + type tags */}
            <div className="flex items-center gap-2 mb-4">
              <span className="tag text-xs">{currentQuestion.type.replace('_', ' ')}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                currentQuestion.difficulty === 'easy' ? 'text-space-green' :
                currentQuestion.difficulty === 'hard' ? 'text-space-pink' : 'text-space-orange'
              }`}
                style={{
                  background: currentQuestion.difficulty === 'easy' ? 'rgba(0,255,178,0.1)' :
                    currentQuestion.difficulty === 'hard' ? 'rgba(255,79,216,0.1)' : 'rgba(255,159,67,0.1)'
                }}>
                {currentQuestion.difficulty}
              </span>
              {currentQuestion.concept && (
                <span className="text-white/30 text-xs">• {currentQuestion.concept}</span>
              )}
            </div>

            <p className="text-white font-semibold text-lg leading-relaxed mb-6">
              {currentQuestion.question}
            </p>

            {/* MCQ Options */}
            {currentQuestion.type === 'mcq' && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options.map((opt, i) => (
                  <motion.button
                    key={i}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setAnswers(a => ({ ...a, [currentQuestion.id]: opt }))}
                    className={`w-full text-left px-5 py-4 rounded-2xl border transition-all duration-200 text-sm ${
                      answers[currentQuestion.id] === opt
                        ? 'border-space-blue bg-space-blue/10 text-white'
                        : 'border-white/10 text-white/70 hover:border-white/30 hover:text-white hover:bg-white/[0.03]'
                    }`}
                    style={answers[currentQuestion.id] === opt ? {
                      boxShadow: '0 0 15px rgba(0,229,255,0.15)'
                    } : {}}
                  >
                    {opt}
                  </motion.button>
                ))}
              </div>
            )}

            {/* Text answer */}
            {(currentQuestion.type === 'short_answer' || currentQuestion.type === 'viva') && (
              <textarea
                value={answers[currentQuestion.id] || ''}
                onChange={(e) => setAnswers(a => ({ ...a, [currentQuestion.id]: e.target.value }))}
                placeholder="Type your answer here..."
                className="input-space h-32 resize-none"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentQ(q => Math.max(0, q - 1))}
            disabled={currentQ === 0}
            className="btn-ghost disabled:opacity-30"
          >
            Previous
          </button>
          <div className="flex items-center gap-2">
            {quiz.questions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentQ(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentQ ? 'w-6 bg-space-blue' :
                  answers[quiz.questions[i].id] ? 'bg-space-green' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          {currentQ < quiz.questions.length - 1 ? (
            <button
              onClick={() => setCurrentQ(q => q + 1)}
              className="btn-primary flex items-center gap-2"
            >
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary flex items-center gap-2"
              style={{ background: 'linear-gradient(135deg, #00FFB2, #00E5FF)' }}
            >
              {submitting ? <Loader size={16} className="animate-spin" /> : <Trophy size={16} />}
              Submit Quiz
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Quiz Setup ────────────────────────────────────────────────
function QuizSetup({ difficulty, setDifficulty, quizType, setQuizType, numQuestions, setNumQuestions, loading, onGenerate, onBack }: any) {
  return (
    <div className="min-h-screen bg-space-bg flex items-center justify-center px-4">
      <div className="max-w-lg w-full">
        <button onClick={onBack} className="flex items-center gap-2 text-white/40 hover:text-white text-sm mb-8 transition-colors">
          <ArrowLeft size={16} /> Back to Galaxy
        </button>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 neon-border">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(0,255,178,0.1)', border: '1px solid rgba(0,255,178,0.3)' }}>
              <Brain size={24} className="text-space-green" />
            </div>
            <div>
              <h1 className="font-display font-bold text-white text-2xl">Generate Quiz</h1>
              <p className="text-white/40 text-sm">AI-powered assessment from your material</p>
            </div>
          </div>

          {/* Difficulty */}
          <div className="mb-6">
            <label className="text-xs text-white/50 mb-2 block font-medium">DIFFICULTY</label>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'medium', 'hard'] as const).map(d => (
                <button key={d} onClick={() => setDifficulty(d)}
                  className={`py-3 rounded-xl text-sm font-semibold transition-all capitalize ${
                    difficulty === d ? 'text-space-bg' : 'text-white/50 border border-white/10 hover:border-white/30'
                  }`}
                  style={difficulty === d ? {
                    background: d === 'easy' ? 'linear-gradient(135deg, #00FFB2, #00E5FF)' :
                      d === 'medium' ? 'linear-gradient(135deg, #FF9F43, #FFD700)' :
                      'linear-gradient(135deg, #FF4FD8, #FF6B6B)'
                  } : {}}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Type */}
          <div className="mb-6">
            <label className="text-xs text-white/50 mb-2 block font-medium">QUIZ TYPE</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { v: 'mcq', label: '📝 Multiple Choice' },
                { v: 'short_answer', label: '✍️ Short Answer' },
                { v: 'viva', label: '🎤 Viva Questions' },
                { v: 'mixed', label: '🔀 Mixed' },
              ].map(({ v, label }) => (
                <button key={v} onClick={() => setQuizType(v as any)}
                  className={`py-3 px-4 rounded-xl text-sm font-medium text-left transition-all ${
                    quizType === v ? 'border border-space-blue bg-space-blue/10 text-white' : 'border border-white/10 text-white/50 hover:border-white/30 hover:text-white/70'
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Questions count */}
          <div className="mb-8">
            <label className="text-xs text-white/50 mb-2 block font-medium">NUMBER OF QUESTIONS: {numQuestions}</label>
            <input type="range" min={5} max={20} value={numQuestions} onChange={e => setNumQuestions(+e.target.value)}
              className="w-full accent-space-blue" />
            <div className="flex justify-between text-xs text-white/30 mt-1">
              <span>5</span><span>20</span>
            </div>
          </div>

          <button onClick={onGenerate} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-4 text-base">
            {loading ? <><Loader size={18} className="animate-spin" /> Generating...</> : <><Brain size={18} /> Generate Quiz</>}
          </button>
        </motion.div>
      </div>
    </div>
  )
}

// ─── Quiz Results ──────────────────────────────────────────────
function QuizResults({ result, onRetry, onBack }: { result: QuizResult, onRetry: () => void, onBack: () => void }) {
  const gradeColor = result.percentage >= 80 ? '#00FFB2' : result.percentage >= 60 ? '#FFD700' : '#FF4FD8'

  return (
    <div className="min-h-screen bg-space-bg px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <div className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: `${gradeColor}15`, border: `2px solid ${gradeColor}40`, boxShadow: `0 0 30px ${gradeColor}30` }}>
            <span className="font-display font-black text-3xl" style={{ color: gradeColor }}>{result.grade}</span>
          </div>
          <h1 className="font-display font-bold text-white text-4xl mb-2">{result.percentage.toFixed(1)}%</h1>
          <p className="text-white/50">{result.score} / {result.total} correct</p>
        </motion.div>

        {/* Improvement tip */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="glass-card p-5 mb-6 flex gap-3">
          <Lightbulb size={20} className="text-space-orange flex-shrink-0 mt-0.5" />
          <p className="text-white/70 text-sm leading-relaxed">{result.improvement_suggestions}</p>
        </motion.div>

        {/* Weak / Strong areas */}
        {(result.weak_areas.length > 0 || result.strong_areas.length > 0) && (
          <div className="grid grid-cols-2 gap-4 mb-6">
            {result.weak_areas.length > 0 && (
              <div className="glass-card p-4">
                <p className="text-space-pink text-xs font-bold mb-2 flex items-center gap-1">
                  <AlertTriangle size={12} /> NEEDS WORK
                </p>
                {result.weak_areas.slice(0, 4).map((a, i) => (
                  <p key={i} className="text-white/60 text-xs mb-1">• {a}</p>
                ))}
              </div>
            )}
            {result.strong_areas.length > 0 && (
              <div className="glass-card p-4">
                <p className="text-space-green text-xs font-bold mb-2 flex items-center gap-1">
                  <CheckCircle2 size={12} /> STRONG AREAS
                </p>
                {result.strong_areas.slice(0, 4).map((a, i) => (
                  <p key={i} className="text-white/60 text-xs mb-1">• {a}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Misconceptions */}
        {result.misconceptions.length > 0 && (
          <div className="mb-6">
            <h3 className="font-bold text-white text-lg mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-space-pink" />
              Misconceptions Detected ({result.misconceptions.length})
            </h3>
            <div className="space-y-3">
              {result.misconceptions.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                  className="glass-card p-5 border-l-2" style={{ borderColor: '#FF4FD8' }}>
                  <p className="text-white/70 text-sm mb-3 font-medium">{m.question}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs mb-3">
                    <div className="glass-card p-3 border-space-pink/20">
                      <p className="text-space-pink font-bold mb-1">Your Answer</p>
                      <p className="text-white/60">{m.user_answer || 'No answer'}</p>
                    </div>
                    <div className="glass-card p-3 border-space-green/20">
                      <p className="text-space-green font-bold mb-1">Correct Answer</p>
                      <p className="text-white/60">{m.correct_answer}</p>
                    </div>
                  </div>
                  <div className="text-xs text-white/50 space-y-1">
                    <p><span className="text-space-orange font-semibold">Why wrong:</span> {m.why_wrong}</p>
                    <p><span className="text-space-blue font-semibold">Correction:</span> {m.correct_explanation}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Answer breakdown */}
        <div className="mb-8">
          <h3 className="font-bold text-white text-lg mb-4">Full Breakdown</h3>
          <div className="space-y-2">
            {result.graded_answers.map((a, i) => (
              <div key={i} className={`glass-card p-4 border-l-2 ${a.is_correct ? 'border-space-green' : 'border-space-pink'}`}>
                <div className="flex items-start gap-3">
                  {a.is_correct ? <CheckCircle2 size={16} className="text-space-green flex-shrink-0 mt-0.5" /> : <XCircle size={16} className="text-space-pink flex-shrink-0 mt-0.5" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm mb-1">{a.question}</p>
                    {!a.is_correct && (
                      <p className="text-white/40 text-xs">Your: <span className="text-space-pink">{a.user_answer || '—'}</span> → Correct: <span className="text-space-green">{a.correct_answer}</span></p>
                    )}
                    {a.explanation && <p className="text-white/40 text-xs mt-1 italic">{a.explanation}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          <button onClick={onRetry} className="btn-primary flex-1 flex items-center justify-center gap-2">
            <RefreshCw size={16} /> Try Again
          </button>
          <button onClick={onBack} className="btn-ghost flex-1 flex items-center justify-center gap-2">
            <Star size={16} /> Back to Galaxy
          </button>
        </div>
      </div>
    </div>
  )
}
