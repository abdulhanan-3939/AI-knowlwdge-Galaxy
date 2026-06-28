// AI Chat Page — RAG-powered Galaxy Chat
import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, Send, MessageSquare, Brain, Loader,
  Star, Sparkles, RefreshCw, ChevronRight, Bot, User
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sendMessage, getChatHistory, getSuggestedQuestions } from '../lib/api'
import type { ChatMessage } from '../types'
import toast from 'react-hot-toast'
import { v4 as uuidv4 } from 'uuid'

export default function ChatPage() {
  const { docId } = useParams<{ docId: string }>()
  const navigate = useNavigate()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [sessionId] = useState(() => uuidv4())
  const [isTyping, setIsTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    loadHistory()
    loadSuggestions()
  }, [docId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const loadHistory = async () => {
    try {
      const res = await getChatHistory(docId!, sessionId)
      if (res.data.messages.length > 0) {
        setMessages(res.data.messages)
      } else {
        // Welcome message
        setMessages([{
          role: 'assistant',
          content: "🌌 Welcome to your **AI Galaxy Chat**! I'm trained on your uploaded material and can answer questions, clarify concepts, and help you understand complex topics.\n\nWhat would you like to explore?",
          created_at: new Date().toISOString()
        }])
      }
    } catch {
      setMessages([{
        role: 'assistant',
        content: "🌌 Welcome! Ask me anything about your uploaded material.",
        created_at: new Date().toISOString()
      }])
    }
  }

  const loadSuggestions = async () => {
    try {
      const res = await getSuggestedQuestions(docId!)
      setSuggestions(res.data.suggestions.slice(0, 4))
    } catch {}
  }

  const handleSend = useCallback(async (text?: string) => {
    const message = (text || input).trim()
    if (!message || loading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: message }])
    setLoading(true)
    setIsTyping(true)

    try {
      const res = await sendMessage({ document_id: docId!, message, session_id: sessionId })
      setIsTyping(false)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.response,
        sources: res.data.sources
      }])
    } catch {
      setIsTyping(false)
      toast.error('Failed to get response')
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Sorry, I encountered an error. Please try again."
      }])
    } finally {
      setLoading(false)
    }
  }, [input, loading, docId, sessionId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="min-h-screen bg-space-bg flex flex-col" style={{ height: '100vh' }}>
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 flex items-center gap-4 border-b border-white/[0.05]"
        style={{ background: 'rgba(5,8,22,0.95)', backdropFilter: 'blur(20px)' }}>
        <button onClick={() => navigate(`/galaxy/${docId}`)}
          className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-all">
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(255,79,216,0.15)', border: '1px solid rgba(255,79,216,0.3)', boxShadow: '0 0 15px rgba(255,79,216,0.2)' }}>
            <Brain size={18} className="text-space-pink" />
          </div>
          <div>
            <h1 className="font-display font-bold text-white text-base">AI Galaxy Chat</h1>
            <p className="text-white/40 text-xs flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-space-green inline-block animate-pulse" />
              RAG-powered • Answers from your material
            </p>
          </div>
        </div>
        <button onClick={() => navigate(`/quiz/${docId}`)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-space-green hover:bg-space-green/10 transition-all border border-space-green/20">
          <Star size={13} /> Quiz
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        <div className="max-w-3xl mx-auto w-full space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-1"
                    style={{ background: 'rgba(255,79,216,0.15)', border: '1px solid rgba(255,79,216,0.25)' }}>
                    <Bot size={14} className="text-space-pink" />
                  </div>
                )}

                <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  <div className={`px-5 py-4 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'text-white rounded-tr-sm'
                      : 'text-white/85 rounded-tl-sm glass-card'
                  }`}
                    style={msg.role === 'user' ? {
                      background: 'linear-gradient(135deg, rgba(0,229,255,0.2), rgba(0,255,178,0.15))',
                      border: '1px solid rgba(0,229,255,0.2)',
                    } : {}}>
                    {msg.role === 'assistant' ? (
                      <div className="prose-space">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>

                  {/* Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <span className="text-white/30 text-xs">Sources:</span>
                      {msg.sources.map((s, si) => (
                        <span key={si} className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.2)', color: '#00E5FF' }}>
                          {s.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-1"
                    style={{ background: 'rgba(0,229,255,0.15)', border: '1px solid rgba(0,229,255,0.25)' }}>
                    <User size={14} className="text-space-blue" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(255,79,216,0.15)', border: '1px solid rgba(255,79,216,0.25)' }}>
                <Bot size={14} className="text-space-pink" />
              </div>
              <div className="glass-card px-5 py-4 rounded-2xl rounded-tl-sm">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-space-pink/60"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ repeat: Infinity, duration: 1, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && messages.length <= 2 && (
        <div className="flex-shrink-0 px-4 pb-3">
          <div className="max-w-3xl mx-auto">
            <p className="text-white/30 text-xs mb-2 flex items-center gap-1">
              <Sparkles size={11} /> Suggested questions
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(s)}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-white/60 hover:text-white transition-all"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {s.length > 55 ? s.substring(0, 55) + '…' : s}
                  <ChevronRight size={11} className="flex-shrink-0 opacity-50" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex-shrink-0 px-4 pb-6 pt-2 border-t border-white/[0.05]"
        style={{ background: 'rgba(5,8,22,0.95)', backdropFilter: 'blur(20px)' }}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-3 glass-card p-3" style={{ border: '1px solid rgba(0,229,255,0.15)' }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your material..."
              disabled={loading}
              rows={1}
              className="flex-1 bg-transparent text-white placeholder-white/30 text-sm resize-none focus:outline-none"
              style={{ maxHeight: 120, minHeight: 36 }}
              onInput={(e) => {
                const el = e.target as HTMLTextAreaElement
                el.style.height = 'auto'
                el.style.height = Math.min(el.scrollHeight, 120) + 'px'
              }}
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all disabled:opacity-30"
              style={{
                background: input.trim() ? 'linear-gradient(135deg, #FF4FD8, #FF9F43)' : 'rgba(255,255,255,0.05)',
                boxShadow: input.trim() ? '0 0 15px rgba(255,79,216,0.4)' : 'none'
              }}
            >
              {loading ? <Loader size={16} className="text-white animate-spin" /> : <Send size={16} className="text-white" />}
            </button>
          </div>
          <p className="text-white/20 text-xs text-center mt-2">
            Press Enter to send • Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
