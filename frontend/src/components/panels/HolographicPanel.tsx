// Holographic Panel — shows concept detail when planet is clicked
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, Brain, Lightbulb, Globe, BookOpen, Route,
  CheckCircle, PlayCircle, AlertTriangle, Circle,
  Zap, ChevronDown, ChevronUp, ExternalLink
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { useGalaxyStore } from '../../stores'
import { explainConcept, getConceptResources, updateProgress } from '../../lib/api'
import type { LearningResource } from '../../types'
import toast from 'react-hot-toast'

const STATUS_CONFIG = {
  not_started: { label: 'Not Started', icon: Circle, color: '#94A3B8', cls: 'planet-status-not_started' },
  learning: { label: 'Learning', icon: PlayCircle, color: '#FFD700', cls: 'planet-status-learning' },
  weak: { label: 'Needs Review', icon: AlertTriangle, color: '#FF4FD8', cls: 'planet-status-weak' },
  mastered: { label: 'Mastered', icon: CheckCircle, color: '#00FFB2', cls: 'planet-status-mastered' },
}

export default function HolographicPanel() {
  const { selectedConcept, isPanelOpen, setIsPanelOpen, setSelectedConcept, setGalaxyData, galaxyData } = useGalaxyStore()
  const [tab, setTab] = useState<'overview' | 'explain' | 'resources'>('overview')
  const [explanation, setExplanation] = useState('')
  const [resources, setResources] = useState<LearningResource[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedSections, setExpandedSections] = useState({ examples: true, uses: true })

  useEffect(() => {
    if (selectedConcept) {
      setTab('overview')
      setExplanation('')
      setResources([])
    }
  }, [selectedConcept?.id])

  const handleClose = () => {
    setIsPanelOpen(false)
    setSelectedConcept(null)
  }

  const handleTabChange = async (newTab: 'overview' | 'explain' | 'resources') => {
    setTab(newTab)
    if (!selectedConcept) return

    if (newTab === 'explain' && !explanation) {
      setLoading(true)
      try {
        const res = await explainConcept(selectedConcept.id)
        setExplanation(res.data.explanation)
      } catch {
        setExplanation('Failed to generate explanation. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    if (newTab === 'resources' && resources.length === 0) {
      setLoading(true)
      try {
        const res = await getConceptResources(selectedConcept.id)
        setResources(res.data.resources)
      } catch {
        toast.error('Failed to load resources')
      } finally {
        setLoading(false)
      }
    }
  }

  const handleStatusUpdate = async (status: string) => {
    if (!selectedConcept || !galaxyData) return
    try {
      await updateProgress({
        concept_id: selectedConcept.id,
        document_id: selectedConcept.document_id,
        status
      })
      // Update local galaxy data
      const updatedConcepts = galaxyData.concepts.map(c =>
        c.id === selectedConcept.id ? { ...c, mastery_status: status as any } : c
      )
      setGalaxyData({ ...galaxyData, concepts: updatedConcepts })
      toast.success(`Marked as ${status.replace('_', ' ')}!`)
    } catch {
      toast.error('Failed to update progress')
    }
  }

  if (!selectedConcept || !isPanelOpen) return null

  const statusConfig = STATUS_CONFIG[selectedConcept.mastery_status] || STATUS_CONFIG.not_started

  const RESOURCE_ICONS: Record<string, string> = {
    youtube: '▶',
    course: '🎓',
    article: '📄',
    documentation: '📚',
    research_paper: '🔬',
    interactive: '🎮',
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 50, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 50, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="holographic-panel"
        style={{
          top: 80,
          right: 20,
          width: 400,
          maxHeight: 'calc(100vh - 100px)',
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Scanline effect */}
        <div className="scanline-effect absolute inset-0 pointer-events-none rounded-3xl overflow-hidden" />

        {/* Header */}
        <div className="p-5 border-b border-white/[0.06]">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: `${selectedConcept.color}20`,
                  border: `1px solid ${selectedConcept.color}40`,
                  boxShadow: `0 0 15px ${selectedConcept.color}30`
                }}
              >
                <Brain size={20} style={{ color: selectedConcept.color }} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-white text-lg leading-tight truncate">
                  {selectedConcept.name}
                </h2>
                <span className="tag text-xs mt-1" style={{
                  background: `${selectedConcept.color}15`,
                  borderColor: `${selectedConcept.color}30`,
                  color: selectedConcept.color
                }}>
                  {selectedConcept.planet_type} • {selectedConcept.cluster_group || 'General'}
                </span>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* Status badges */}
          <div className="flex items-center gap-2">
            <statusConfig.icon size={14} style={{ color: statusConfig.color }} />
            <span className={`text-xs font-medium ${statusConfig.cls}`}>{statusConfig.label}</span>
            <span className="text-white/20 text-xs">•</span>
            <span className="text-white/40 text-xs">
              Importance: {Math.round(selectedConcept.importance_score * 100)}%
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/[0.06]">
          {[
            { id: 'overview', label: 'Overview', icon: Brain },
            { id: 'explain', label: 'AI Explain', icon: Lightbulb },
            { id: 'resources', label: 'Resources', icon: BookOpen },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => handleTabChange(id as any)}
              className={`flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                tab === id
                  ? 'text-space-blue border-b-2 border-space-blue'
                  : 'text-white/40 hover:text-white/70'
              }`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          {/* Overview Tab */}
          {tab === 'overview' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {/* Short description */}
              <div className="glass-card p-4">
                <p className="text-white/70 text-sm leading-relaxed">
                  {selectedConcept.short_description}
                </p>
              </div>

              {/* Examples */}
              {selectedConcept.examples && selectedConcept.examples.length > 0 && (
                <div className="glass-card p-4">
                  <button
                    className="flex items-center justify-between w-full text-left mb-3"
                    onClick={() => setExpandedSections(s => ({ ...s, examples: !s.examples }))}
                  >
                    <div className="flex items-center gap-2">
                      <Zap size={14} className="text-space-orange" />
                      <span className="text-sm font-semibold text-white">Examples</span>
                    </div>
                    {expandedSections.examples ? <ChevronUp size={14} className="text-white/40" /> : <ChevronDown size={14} className="text-white/40" />}
                  </button>
                  {expandedSections.examples && (
                    <ul className="space-y-1.5">
                      {selectedConcept.examples.map((ex, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                          <span className="text-space-orange mt-0.5 flex-shrink-0">•</span>
                          {ex}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Real world uses */}
              {selectedConcept.real_world_uses && selectedConcept.real_world_uses.length > 0 && (
                <div className="glass-card p-4">
                  <button
                    className="flex items-center justify-between w-full text-left mb-3"
                    onClick={() => setExpandedSections(s => ({ ...s, uses: !s.uses }))}
                  >
                    <div className="flex items-center gap-2">
                      <Globe size={14} className="text-space-green" />
                      <span className="text-sm font-semibold text-white">Real World Uses</span>
                    </div>
                    {expandedSections.uses ? <ChevronUp size={14} className="text-white/40" /> : <ChevronDown size={14} className="text-white/40" />}
                  </button>
                  {expandedSections.uses && (
                    <ul className="space-y-1.5">
                      {selectedConcept.real_world_uses.map((use, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-white/60">
                          <span className="text-space-green mt-0.5 flex-shrink-0">•</span>
                          {use}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Progress update */}
              <div className="glass-card p-4">
                <p className="text-xs text-white/40 mb-3 font-medium">Update your mastery:</p>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                    <button
                      key={key}
                      onClick={() => handleStatusUpdate(key)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                        selectedConcept.mastery_status === key
                          ? 'border opacity-100'
                          : 'border border-transparent hover:border-white/10 opacity-60 hover:opacity-80'
                      }`}
                      style={selectedConcept.mastery_status === key ? {
                        background: `${cfg.color}15`,
                        borderColor: `${cfg.color}40`,
                        color: cfg.color
                      } : { color: cfg.color }}
                    >
                      <cfg.icon size={12} />
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* AI Explain Tab */}
          {tab === 'explain' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {loading ? (
                <div className="flex flex-col items-center gap-4 py-12">
                  <div className="w-10 h-10 rounded-full border-2 border-space-blue/30 border-t-space-blue animate-spin" />
                  <p className="text-white/40 text-sm">Generating AI explanation...</p>
                </div>
              ) : explanation ? (
                <div className="glass-card p-4 prose-space">
                  <ReactMarkdown>{explanation}</ReactMarkdown>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-10">
                  <Lightbulb size={36} className="text-space-blue/40" />
                  <p className="text-white/40 text-sm text-center">Click "AI Explain" tab to generate explanation</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Resources Tab */}
          {tab === 'resources' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              {loading ? (
                <div className="flex flex-col items-center gap-4 py-12">
                  <div className="w-10 h-10 rounded-full border-2 border-space-pink/30 border-t-space-pink animate-spin" />
                  <p className="text-white/40 text-sm">Finding best resources...</p>
                </div>
              ) : resources.length > 0 ? (
                resources.map((r, i) => (
                  <motion.a
                    key={i}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    className="glass-card-hover p-4 flex gap-3 cursor-pointer no-underline block"
                  >
                    <div className="w-10 h-10 rounded-xl bg-space-deep flex items-center justify-center flex-shrink-0 text-lg">
                      {RESOURCE_ICONS[r.resource_type] || '📖'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-sm font-semibold text-white truncate">{r.title}</p>
                        <ExternalLink size={12} className="text-white/30 flex-shrink-0" />
                      </div>
                      <p className="text-xs text-white/50 line-clamp-2 mb-2">{r.description}</p>
                      <div className="flex items-center gap-2">
                        <span className="tag text-xs">{r.platform}</span>
                        {r.is_free && <span className="tag-green text-xs px-2 py-0.5 rounded-full text-xs font-medium" style={{background:'rgba(0,255,178,0.1)',border:'1px solid rgba(0,255,178,0.2)',color:'#00FFB2'}}>Free</span>}
                        {r.duration && <span className="text-white/30 text-xs">{r.duration}</span>}
                      </div>
                    </div>
                  </motion.a>
                ))
              ) : (
                <div className="flex flex-col items-center gap-3 py-10">
                  <BookOpen size={36} className="text-space-blue/40" />
                  <p className="text-white/40 text-sm text-center">Switch to Resources tab to load them</p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
