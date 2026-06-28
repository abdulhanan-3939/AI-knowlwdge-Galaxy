// Dashboard Page — Document Library
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import {
  Upload, FileText, Trash2, ExternalLink, Star, Brain,
  MessageSquare, BarChart2, Plus, Loader, AlertCircle,
  Clock, BookOpen, LogOut, ChevronRight
} from 'lucide-react'
import { useAuthStore, useAppStore } from '../stores'
import { uploadDocument, listDocuments, deleteDocument } from '../lib/api'
import type { Document } from '../types'
import toast from 'react-hot-toast'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuthStore()
  const { documents, setDocuments, addDocument, removeDocument, isUploading, setIsUploading } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [uploadTitle, setUploadTitle] = useState('')
  const [showUpload, setShowUpload] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)

  useEffect(() => {
    fetchDocuments()
  }, [])

  const fetchDocuments = async () => {
    try {
      const res = await listDocuments()
      setDocuments(res.data.documents)
    } catch {
      toast.error('Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return
    setPendingFile(file)
    setUploadTitle(file.name.replace('.pdf', ''))
    setShowUpload(true)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: isUploading
  })

  const handleUpload = async () => {
    if (!pendingFile) return
    setIsUploading(true)
    const formData = new FormData()
    formData.append('file', pendingFile)
    formData.append('title', uploadTitle || pendingFile.name)

    const toastId = toast.loading('Processing your document with AI...')
    try {
      const res = await uploadDocument(formData)
      await fetchDocuments()
      toast.success(`Galaxy created with ${res.data.concepts_count} concepts!`, { id: toastId })
      setShowUpload(false)
      setPendingFile(null)
      navigate(`/galaxy/${res.data.document_id}`)
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Upload failed', { id: toastId })
    } finally {
      setIsUploading(false)
    }
  }

  const handleDelete = async (doc: Document) => {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return
    try {
      await deleteDocument(doc.id)
      removeDocument(doc.id)
      toast.success('Document deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  return (
    <div className="min-h-screen bg-space-bg">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 px-6 py-4 flex items-center justify-between"
        style={{ background: 'rgba(5,8,22,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #00E5FF, #00FFB2)', boxShadow: '0 0 20px rgba(0,229,255,0.4)' }}>
            <Star size={18} className="text-space-bg" fill="currentColor" />
          </div>
          <span className="font-display font-bold text-white">AI Knowledge Galaxy</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/progress')} className="btn-ghost text-sm flex items-center gap-2">
            <BarChart2 size={14} /> Progress
          </button>
          <div className="flex items-center gap-3 pl-3 border-l border-white/10">
            <div className="text-right hidden sm:block">
              <div className="text-white text-sm font-medium">{user?.full_name || user?.email?.split('@')[0]}</div>
              <div className="text-white/40 text-xs">{user?.email}</div>
            </div>
            <button onClick={signOut} className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-10">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="font-display font-bold text-4xl text-white mb-2">
            Your <span className="gradient-text">Knowledge Galaxies</span>
          </h1>
          <p className="text-white/50">Upload a PDF to create an interactive 3D knowledge galaxy.</p>
        </motion.div>

        {/* Upload Area */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-8">
          <AnimatePresence>
            {!showUpload ? (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-300 ${
                  isDragActive
                    ? 'border-space-blue bg-space-blue/5'
                    : 'border-white/10 hover:border-space-blue/40 hover:bg-white/[0.02]'
                }`}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.2)' }}>
                    <Upload size={28} className="text-space-blue" />
                  </div>
                  <div>
                    <p className="text-white font-semibold text-lg mb-1">
                      {isDragActive ? 'Drop your PDF here...' : 'Upload a PDF to create a galaxy'}
                    </p>
                    <p className="text-white/40 text-sm">Drag & drop or click to select • Max 50MB</p>
                  </div>
                  <button className="btn-primary flex items-center gap-2">
                    <Plus size={16} /> Choose PDF
                  </button>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="glass-card p-6 neon-border"
              >
                <div className="flex items-start gap-4 mb-5">
                  <div className="w-12 h-12 rounded-xl bg-space-blue/10 border border-space-blue/20 flex items-center justify-center flex-shrink-0">
                    <FileText size={22} className="text-space-blue" />
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold mb-1">{pendingFile?.name}</p>
                    <p className="text-white/40 text-sm">{formatBytes(pendingFile?.size || 0)}</p>
                  </div>
                </div>
                <div className="mb-4">
                  <label className="text-xs text-white/50 mb-1.5 block">Galaxy Title</label>
                  <input
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    className="input-space"
                    placeholder="Name your knowledge galaxy..."
                  />
                </div>
                <div className="flex gap-3">
                  <button onClick={handleUpload} disabled={isUploading} className="btn-primary flex items-center gap-2 flex-1 justify-center">
                    {isUploading ? <><Loader size={16} className="animate-spin" /> Processing...</> : <><Brain size={16} /> Generate Galaxy</>}
                  </button>
                  <button onClick={() => { setShowUpload(false); setPendingFile(null) }} className="btn-ghost">
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Documents Grid */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-12 h-12 rounded-full border-2 border-space-blue/30 border-t-space-blue animate-spin" />
          </div>
        ) : documents.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
            <BookOpen size={48} className="text-white/20 mx-auto mb-4" />
            <p className="text-white/40 text-lg">No galaxies yet. Upload your first PDF!</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {documents.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="glass-card-hover p-5 group"
              >
                {/* Status badge */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`tag text-xs ${doc.status === 'ready' ? '' : doc.status === 'processing' ? 'tag-orange' : 'tag-pink'}`}
                    style={doc.status === 'ready' ? {} : doc.status === 'processing' ? {
                      background: 'rgba(255,159,67,0.1)', borderColor: 'rgba(255,159,67,0.3)', color: '#FF9F43'
                    } : { background: 'rgba(255,79,216,0.1)', borderColor: 'rgba(255,79,216,0.3)', color: '#FF4FD8' }}>
                    {doc.status === 'processing' ? <Loader size={10} className="animate-spin" /> : null}
                    {doc.status}
                  </span>
                  <button
                    onClick={() => handleDelete(doc)}
                    className="p-1.5 rounded-lg text-white/20 hover:text-space-pink hover:bg-space-pink/10 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mb-4">
                  <h3 className="font-display font-bold text-white text-lg leading-tight mb-2 line-clamp-2">{doc.title}</h3>
                  <div className="flex items-center gap-3 text-white/40 text-xs">
                    <span className="flex items-center gap-1"><Clock size={10} />{formatDate(doc.created_at)}</span>
                    {doc.page_count && <span>{doc.page_count} pages</span>}
                    {doc.word_count && <span>{(doc.word_count / 1000).toFixed(1)}k words</span>}
                  </div>
                </div>

                {/* Action buttons */}
                {doc.status === 'ready' && (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => navigate(`/galaxy/${doc.id}`)}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-medium text-space-blue hover:bg-space-blue/10 transition-all border border-space-blue/20"
                    >
                      <Star size={14} />
                      Galaxy
                    </button>
                    <button
                      onClick={() => navigate(`/chat/${doc.id}`)}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-medium text-space-pink hover:bg-space-pink/10 transition-all border border-space-pink/20"
                    >
                      <MessageSquare size={14} />
                      Chat
                    </button>
                    <button
                      onClick={() => navigate(`/quiz/${doc.id}`)}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-medium text-space-green hover:bg-space-green/10 transition-all border border-space-green/20"
                    >
                      <Brain size={14} />
                      Quiz
                    </button>
                  </div>
                )}
                {doc.status === 'error' && (
                  <div className="flex items-center gap-2 text-space-pink text-xs">
                    <AlertCircle size={14} /> {doc.error_message || 'Processing failed'}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
