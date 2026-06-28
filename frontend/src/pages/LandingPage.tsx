// Landing Page — Hero + Features showcase
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import { Stars, OrbitControls } from '@react-three/drei'
import { Suspense, useEffect, useRef } from 'react'
import {
  Rocket, Brain, MessageSquare, Trophy, Target,
  Zap, Globe, ChevronRight, Star, ArrowRight
} from 'lucide-react'
import { useAuthStore } from '../stores'

function MiniGalaxy() {
  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 0, 0]} intensity={2} color="#00E5FF" />
      <Stars radius={60} depth={30} count={3000} factor={2} fade speed={0.3} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.3} />
    </>
  )
}

const FEATURES = [
  {
    icon: Brain,
    title: 'Knowledge Galaxy',
    desc: 'Upload PDFs and watch AI transform them into an interactive 3D universe of interconnected concepts.',
    color: '#00E5FF',
    gradient: 'from-space-blue/20 to-transparent'
  },
  {
    icon: Globe,
    title: 'Planet Explorer',
    desc: 'Click any concept-planet to explore definitions, AI explanations, examples, and real-world applications.',
    color: '#00FFB2',
    gradient: 'from-space-green/20 to-transparent'
  },
  {
    icon: MessageSquare,
    title: 'AI Galaxy Chat',
    desc: 'Ask questions and get answers powered by RAG — AI that knows only your uploaded material.',
    color: '#FF4FD8',
    gradient: 'from-space-pink/20 to-transparent'
  },
  {
    icon: Trophy,
    title: 'Smart Quizzes',
    desc: 'Generate MCQ, short-answer, and viva questions at Easy, Medium, or Hard difficulty.',
    color: '#FF9F43',
    gradient: 'from-space-orange/20 to-transparent'
  },
  {
    icon: Target,
    title: 'Misconception Hunter',
    desc: 'AI analyzes your wrong answers and shows exactly why you were wrong and how to fix it.',
    color: '#FF4FD8',
    gradient: 'from-space-pink/20 to-transparent'
  },
  {
    icon: Zap,
    title: 'Progress Tracking',
    desc: 'Track mastery with color-coded planets: Green (Mastered), Yellow (Learning), Red (Weak).',
    color: '#00FFB2',
    gradient: 'from-space-green/20 to-transparent'
  },
]

const STATS = [
  { value: '3D', label: 'Interactive Galaxy' },
  { value: '8', label: 'AI Features' },
  { value: '∞', label: 'Knowledge Nodes' },
  { value: '100%', label: 'AI Powered' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const { session } = useAuthStore()

  return (
    <div className="min-h-screen bg-space-bg overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex items-center justify-between"
        style={{ background: 'rgba(5,8,22,0.8)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #00E5FF, #00FFB2)', boxShadow: '0 0 20px rgba(0,229,255,0.4)' }}>
            <Star size={18} className="text-space-bg" fill="currentColor" />
          </div>
          <span className="font-display font-bold text-white text-lg">AI Knowledge Galaxy</span>
        </div>
        <div className="flex items-center gap-3">
          {session ? (
            <button onClick={() => navigate('/dashboard')} className="btn-primary">
              Open Galaxy
            </button>
          ) : (
            <>
              <button onClick={() => navigate('/auth')} className="btn-ghost text-sm">Sign In</button>
              <button onClick={() => navigate('/auth?mode=signup')} className="btn-primary text-sm">
                Get Started Free
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-6">
        {/* 3D Background */}
        <div className="absolute inset-0 z-0">
          <Canvas camera={{ position: [0, 0, 30], fov: 60 }}>
            <Suspense fallback={null}><MiniGalaxy /></Suspense>
          </Canvas>
        </div>

        {/* Nebula gradients */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-1/3 left-1/4 w-96 h-96 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #00E5FF 0%, transparent 70%)' }} />
          <div className="absolute top-1/2 right-1/4 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #FF4FD8 0%, transparent 70%)' }} />
          <div className="absolute bottom-1/3 left-1/2 w-80 h-80 rounded-full opacity-8"
            style={{ background: 'radial-gradient(circle, #00FFB2 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-6"
          >
            <span className="tag mb-4 inline-flex">
              <Star size={12} fill="currentColor" />
              Powered by Gemini 2.0 Flash
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="font-display font-black text-6xl md:text-8xl leading-[0.9] mb-6"
          >
            <span className="text-white">Explore Knowledge</span>
            <br />
            <span className="gradient-text">Like a Galaxy</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-white/60 text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Upload your lecture notes. Watch AI transform them into an interactive 3D universe of knowledge.
            Explore concepts as planets. Learn, quiz, and master everything.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex items-center justify-center gap-4 mb-16"
          >
            <button
              onClick={() => navigate(session ? '/dashboard' : '/auth?mode=signup')}
              className="btn-primary flex items-center gap-2 text-base px-8 py-4"
            >
              <Rocket size={18} />
              Launch Your Galaxy
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => navigate('/auth')}
              className="btn-ghost flex items-center gap-2 text-base px-8 py-4"
            >
              Sign In
            </button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-4 gap-8 max-w-lg mx-auto"
          >
            {STATS.map(({ value, label }, i) => (
              <div key={i} className="text-center">
                <div className="font-display font-black text-3xl gradient-text">{value}</div>
                <div className="text-white/40 text-xs mt-1">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10"
        >
          <div className="w-6 h-10 border border-white/20 rounded-full flex items-start justify-center p-1">
            <div className="w-1.5 h-3 bg-space-blue rounded-full" />
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 py-32 px-6" style={{ background: 'linear-gradient(to bottom, transparent, #0F172A 20%, #0F172A 80%, transparent)' }}>
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display font-bold text-4xl md:text-5xl text-white mb-4">
              Everything You Need to <span className="gradient-text">Master Anything</span>
            </h2>
            <p className="text-white/50 text-lg max-w-xl mx-auto">
              8 AI-powered features that transform how you learn from any material.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, desc, color, gradient }, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card-hover p-6 group"
              >
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                  style={{ background: `${color}15`, border: `1px solid ${color}30`, boxShadow: `0 0 20px ${color}15` }}>
                  <Icon size={22} style={{ color }} />
                </div>
                <h3 className="font-display font-bold text-white text-lg mb-2">{title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 py-24 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto"
        >
          <h2 className="font-display font-black text-5xl text-white mb-6">
            Ready to explore your <span className="gradient-text-pink">Knowledge Universe?</span>
          </h2>
          <p className="text-white/50 text-lg mb-8">
            Upload your first PDF and watch the magic happen.
          </p>
          <button
            onClick={() => navigate(session ? '/dashboard' : '/auth?mode=signup')}
            className="btn-primary inline-flex items-center gap-2 text-lg px-10 py-4"
          >
            Start for Free <ArrowRight size={18} />
          </button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 px-6 border-t border-white/[0.05] text-center">
        <p className="text-white/30 text-sm">
          AI Knowledge Galaxy — Built with Gemini AI + React Three Fiber
        </p>
      </footer>
    </div>
  )
}
