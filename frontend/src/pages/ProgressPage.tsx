// Progress Dashboard — Learning Analytics
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, BarChart2, CheckCircle2, AlertTriangle,
  PlayCircle, Circle, Brain, Trophy, Loader,
  TrendingUp, Star, Target, Clock, BookOpen
} from 'lucide-react'
import {
  RadialBarChart, RadialBar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  PieChart, Pie, Legend
} from 'recharts'
import { getProgressOverview, getMisconceptions, resolveMisconception } from '../lib/api'
import { useAuthStore } from '../stores'
import toast from 'react-hot-toast'

const STATUS_COLORS = {
  mastered: '#00FFB2',
  learning: '#FFD700',
  weak: '#FF4FD8',
  not_started: '#4A5568',
}

export default function ProgressPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [overview, setOverview] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null)
  const [misconceptions, setMisconceptions] = useState<any[]>([])
  const [loadingMisconceptions, setLoadingMisconceptions] = useState(false)

  useEffect(() => {
    loadOverview()
  }, [])

  const loadOverview = async () => {
    try {
      const res = await getProgressOverview()
      setOverview(res.data)
      if (res.data.documents.length > 0) {
        setSelectedDoc(res.data.documents[0].id)
        loadMisconceptions(res.data.documents[0].id)
      }
    } catch {
      toast.error('Failed to load progress')
    } finally {
      setLoading(false)
    }
  }

  const loadMisconceptions = async (docId: string) => {
    setLoadingMisconceptions(true)
    try {
      const res = await getMisconceptions(docId)
      setMisconceptions(res.data.misconceptions)
    } catch {}
    finally { setLoadingMisconceptions(false) }
  }

  const handleResolve = async (id: string) => {
    try {
      await resolveMisconception(id)
      setMisconceptions(prev => prev.map(m => m.id === id ? { ...m, is_resolved: true } : m))
      toast.success('Marked as resolved!')
    } catch {
      toast.error('Failed to resolve')
    }
  }

  const totalMastered = overview?.documents?.reduce((s: number, d: any) => s + d.mastered, 0) || 0
  const totalConcepts = overview?.documents?.reduce((s: number, d: any) => s + d.total_concepts, 0) || 0
  const overallPct = totalConcepts > 0 ? Math.round(totalMastered / totalConcepts * 100) : 0

  const selectedDocData = overview?.documents?.find((d: any) => d.id === selectedDoc)

  const pieData = selectedDocData ? [
    { name: 'Mastered', value: selectedDocData.mastered, fill: STATUS_COLORS.mastered },
    { name: 'Learning', value: (selectedDocData.total_concepts - selectedDocData.mastered - (overview?.misconceptions?.unresolved || 0)), fill: STATUS_COLORS.learning },
    { name: 'Weak', value: overview?.misconceptions?.unresolved || 0, fill: STATUS_COLORS.weak },
    { name: 'Not Started', value: Math.max(0, selectedDocData.total_concepts - selectedDocData.mastered - (overview?.misconceptions?.unresolved || 0)), fill: STATUS_COLORS.not_started },
  ].filter(d => d.value > 0) : []

  const barData = overview?.documents?.map((d: any) => ({
    name: d.title.length > 15 ? d.title.substring(0, 15) + '…' : d.title,
    completion: d.completion,
    concepts: d.total_concepts,
  })) || []

  if (loading) return (
    <div className="min-h-screen bg-space-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-space-blue/30 border-t-space-blue animate-spin" />
        <p className="text-white/40 text-sm">Loading your progress...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-space-bg pb-12">
      {/* Header */}
      <div className="sticky top-0 z-40 px-6 py-4 flex items-center gap-4 border-b border-white/[0.05]"
        style={{ background: 'rgba(5,8,22,0.95)', backdropFilter: 'blur(20px)' }}>
        <button onClick={() => navigate('/dashboard')}
          className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-all">
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-3 flex-1">
          <BarChart2 size={20} className="text-space-blue" />
          <h1 className="font-display font-bold text-white text-xl">Learning Progress</h1>
        </div>
        <span className="text-white/40 text-sm">{user?.email}</span>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8">

        {/* Overview stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { icon: BookOpen, label: 'Documents', value: overview?.documents?.length || 0, color: '#00E5FF' },
            { icon: Brain, label: 'Total Concepts', value: totalConcepts, color: '#00FFB2' },
            { icon: CheckCircle2, label: 'Mastered', value: totalMastered, color: '#00FFB2' },
            { icon: Target, label: 'Overall Progress', value: `${overallPct}%`, color: '#FF9F43' },
          ].map(({ icon: Icon, label, value, color }, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                  <Icon size={16} style={{ color }} />
                </div>
              </div>
              <div className="font-display font-black text-2xl text-white">{value}</div>
              <div className="text-white/40 text-xs mt-1">{label}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Completion bar chart */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="glass-card p-6">
            <h3 className="font-bold text-white text-lg mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-space-blue" /> Document Completion
            </h3>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData} margin={{ left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ background: '#0F172A', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 8, color: '#fff', fontSize: 12 }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(v: any) => [`${Number(v).toFixed(1)}%`, 'Completion']}
                  />
                  <Bar dataKey="completion" radius={[4, 4, 0, 0]}>
                    {barData.map((_: any, i: number) => (
                      <Cell key={i} fill={i % 2 === 0 ? '#00E5FF' : '#00FFB2'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-white/30">
                No data yet — upload a PDF and start learning!
              </div>
            )}
          </motion.div>

          {/* Mastery pie chart */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="glass-card p-6">
            <h3 className="font-bold text-white text-lg mb-2 flex items-center gap-2">
              <Star size={18} className="text-space-orange" /> Mastery Breakdown
            </h3>

            {/* Doc selector */}
            {overview?.documents?.length > 1 && (
              <select
                value={selectedDoc || ''}
                onChange={(e) => { setSelectedDoc(e.target.value); loadMisconceptions(e.target.value) }}
                className="input-space text-xs mb-3 py-1.5"
              >
                {overview.documents.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            )}

            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(0,229,255,0.2)', borderRadius: 8, color: '#fff', fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-40 flex items-center justify-center text-white/30 text-sm">
                Select a document to view breakdown
              </div>
            )}
          </motion.div>
        </div>

        {/* Documents progress list */}
        {overview?.documents?.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="glass-card p-6 mb-8">
            <h3 className="font-bold text-white text-lg mb-4 flex items-center gap-2">
              <BookOpen size={18} className="text-space-green" /> All Documents
            </h3>
            <div className="space-y-4">
              {overview.documents.map((doc: any) => (
                <div key={doc.id} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-sm font-medium truncate">{doc.title}</span>
                      <span className="text-white/40 text-xs ml-2 flex-shrink-0">
                        {doc.mastered}/{doc.total_concepts} mastered
                      </span>
                    </div>
                    <div className="progress-bar">
                      <motion.div
                        className="progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${doc.completion}%` }}
                        transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
                        style={{
                          background: doc.completion >= 80 ? 'linear-gradient(90deg, #00FFB2, #00E5FF)' :
                            doc.completion >= 40 ? 'linear-gradient(90deg, #FFD700, #FF9F43)' :
                            'linear-gradient(90deg, #FF4FD8, #FF6B6B)'
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-bold w-12 text-right" style={{
                    color: doc.completion >= 80 ? '#00FFB2' : doc.completion >= 40 ? '#FFD700' : '#FF4FD8'
                  }}>
                    {doc.completion}%
                  </span>
                  <button onClick={() => navigate(`/galaxy/${doc.id}`)}
                    className="flex-shrink-0 p-2 rounded-lg text-white/40 hover:text-space-blue hover:bg-space-blue/10 transition-all">
                    <Star size={14} />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Misconceptions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-white text-lg flex items-center gap-2">
              <AlertTriangle size={18} className="text-space-pink" />
              Misconception Tracker
              {overview?.misconceptions?.unresolved > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold"
                  style={{ background: 'rgba(255,79,216,0.2)', color: '#FF4FD8' }}>
                  {overview.misconceptions.unresolved} unresolved
                </span>
              )}
            </h3>
            {overview?.documents?.length > 0 && (
              <select
                value={selectedDoc || ''}
                onChange={(e) => { setSelectedDoc(e.target.value); loadMisconceptions(e.target.value) }}
                className="input-space text-xs py-1.5 w-40"
              >
                {overview.documents.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.title.substring(0, 20)}</option>
                ))}
              </select>
            )}
          </div>

          {loadingMisconceptions ? (
            <div className="flex justify-center py-8">
              <Loader size={20} className="text-space-pink animate-spin" />
            </div>
          ) : misconceptions.length === 0 ? (
            <div className="text-center py-10">
              <CheckCircle2 size={36} className="text-space-green mx-auto mb-3" />
              <p className="text-white/40 text-sm">No misconceptions detected yet!</p>
              <p className="text-white/25 text-xs mt-1">Take a quiz to start tracking your understanding.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {misconceptions.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`glass-card p-4 border-l-2 transition-all ${m.is_resolved ? 'opacity-40' : ''}`}
                  style={{ borderColor: m.severity === 'high' ? '#FF4FD8' : m.severity === 'medium' ? '#FF9F43' : '#FFD700' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: m.severity === 'high' ? 'rgba(255,79,216,0.15)' : 'rgba(255,159,67,0.15)',
                            color: m.severity === 'high' ? '#FF4FD8' : '#FF9F43'
                          }}>
                          {m.severity}
                        </span>
                        {m.concepts && <span className="text-white/40 text-xs">• {m.concepts.name}</span>}
                        {m.is_resolved && <span className="text-space-green text-xs flex items-center gap-1"><CheckCircle2 size={11} /> Resolved</span>}
                      </div>
                      <p className="text-white text-sm font-medium mb-2 line-clamp-2">{m.question_text}</p>
                      <p className="text-white/50 text-xs mb-1">
                        <span className="text-space-orange">Why wrong:</span> {m.why_wrong}
                      </p>
                      {m.suggested_topics?.length > 0 && (
                        <p className="text-white/40 text-xs">
                          Review: {m.suggested_topics.slice(0, 3).join(', ')}
                        </p>
                      )}
                    </div>
                    {!m.is_resolved && (
                      <button
                        onClick={() => handleResolve(m.id)}
                        className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-space-green hover:bg-space-green/10 transition-all border border-space-green/20"
                      >
                        <CheckCircle2 size={12} /> Resolve
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
