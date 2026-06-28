// Knowledge Graph Page — Interactive D3 force-directed graph
import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import * as d3 from 'd3'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft, X, BookOpen, Play, Globe, Award,
  ExternalLink, Sparkles, Brain, ChevronRight, Loader,
  Target, Link2, BookMarked, Search
} from 'lucide-react'
import { getGalaxyData, explainConcept } from '../lib/api'
import toast from 'react-hot-toast'

// ─── Types ───────────────────────────────────────────────────────────────────
interface ConceptNode extends d3.SimulationNodeDatum {
  id: string
  name: string
  short_description: string
  detailed_explanation: string
  importance_score: number
  cluster_group: string
  examples?: string[]
  real_world_uses?: string[]
  planet_type?: string
  mastery_status?: string
}

interface RelationshipLink extends d3.SimulationLinkDatum<ConceptNode> {
  id: string
  relationship_type: string
  strength: number
  description: string
}

// ─── External Resource Links ─────────────────────────────────────────────────
function getResources(name: string) {
  const q = encodeURIComponent(name)
  return [
    {
      label: 'Wikipedia',
      url: `https://en.wikipedia.org/wiki/Special:Search?search=${q}`,
      icon: Globe,
      color: '#4A90D9',
      desc: 'Encyclopedia article'
    },
    {
      label: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${q}+explained`,
      icon: Play,
      color: '#FF0000',
      desc: 'Video tutorials'
    },
    {
      label: 'Khan Academy',
      url: `https://www.khanacademy.org/search?page_search_query=${q}`,
      icon: Award,
      color: '#14BF96',
      desc: 'Free lessons'
    },
    {
      label: 'Google Scholar',
      url: `https://scholar.google.com/scholar?q=${q}`,
      icon: Search,
      color: '#4285F4',
      desc: 'Research papers'
    },
    {
      label: 'Coursera',
      url: `https://www.coursera.org/search?query=${q}`,
      icon: BookMarked,
      color: '#0056D2',
      desc: 'Online courses'
    },
  ]
}

// ─── Color map ───────────────────────────────────────────────────────────────
const CLUSTER_COLORS: Record<string, string> = {
  'Core': '#00E5FF',
  'Fundamental': '#00FFB2',
  'Advanced': '#FF4FD8',
  'Application': '#FF9F43',
  'Theory': '#A78BFA',
  'General': '#60A5FA',
}

function getNodeColor(node: ConceptNode) {
  if (node.mastery_status === 'mastered') return '#00FFB2'
  if (node.mastery_status === 'learning') return '#FFD700'
  if (node.mastery_status === 'weak') return '#FF4FD8'
  return CLUSTER_COLORS[node.cluster_group] || '#00E5FF'
}

function getNodeRadius(node: ConceptNode) {
  const base = 18
  return base + (node.importance_score || 0.5) * 22
}

// ─── Concept Detail Panel ────────────────────────────────────────────────────
function ConceptPanel({
  concept,
  onClose,
}: {
  concept: ConceptNode
  onClose: () => void
}) {
  const [aiExplanation, setAiExplanation] = useState<string>('')
  const [loadingAI, setLoadingAI] = useState(false)
  const resources = getResources(concept.name)

  const fetchAI = async () => {
    setLoadingAI(true)
    try {
      const res = await explainConcept(concept.id)
      setAiExplanation(res.data.explanation)
    } catch {
      toast.error('Could not load AI explanation')
    } finally {
      setLoadingAI(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="absolute top-0 right-0 h-full w-full sm:w-[420px] flex flex-col"
      style={{
        background: 'rgba(5, 8, 22, 0.97)',
        backdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(0, 229, 255, 0.12)',
        zIndex: 10,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between p-5 pb-4"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex-1 pr-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: getNodeColor(concept), boxShadow: `0 0 8px ${getNodeColor(concept)}` }} />
            <span className="text-xs font-medium" style={{ color: getNodeColor(concept) }}>
              {concept.cluster_group || 'Concept'}
            </span>
          </div>
          <h2 className="font-display font-bold text-xl text-white leading-tight">{concept.name}</h2>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition-all flex-shrink-0"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">

        {/* Short description */}
        {concept.short_description && (
          <div>
            <p className="text-white/70 text-sm leading-relaxed">{concept.short_description}</p>
          </div>
        )}

        {/* Detailed explanation */}
        {concept.detailed_explanation && (
          <div>
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <BookOpen size={11} /> Explanation
            </h3>
            <p className="text-white/80 text-sm leading-relaxed">{concept.detailed_explanation}</p>
          </div>
        )}

        {/* Examples */}
        {concept.examples && concept.examples.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Target size={11} /> Examples
            </h3>
            <ul className="space-y-1.5">
              {concept.examples.slice(0, 3).map((ex, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-white/70">
                  <ChevronRight size={13} className="text-space-blue mt-0.5 flex-shrink-0" />
                  <span>{ex}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Real-world uses */}
        {concept.real_world_uses && concept.real_world_uses.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Link2 size={11} /> Real-World Uses
            </h3>
            <div className="flex flex-wrap gap-2">
              {concept.real_world_uses.slice(0, 4).map((use, i) => (
                <span key={i}
                  className="px-2.5 py-1 rounded-full text-xs font-medium"
                  style={{ background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.18)', color: '#00E5FF' }}>
                  {use}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* AI Explanation */}
        <div>
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles size={11} /> AI Explanation
          </h3>
          {aiExplanation ? (
            <p className="text-white/80 text-sm leading-relaxed">{aiExplanation}</p>
          ) : (
            <button
              onClick={fetchAI}
              disabled={loadingAI}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-medium transition-all"
              style={{
                background: 'rgba(0,229,255,0.08)',
                border: '1px solid rgba(0,229,255,0.2)',
                color: '#00E5FF',
              }}
            >
              {loadingAI
                ? <><Loader size={14} className="animate-spin" /> Generating...</>
                : <><Brain size={14} /> Generate AI Explanation</>}
            </button>
          )}
        </div>

        {/* External Study Resources */}
        <div>
          <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <ExternalLink size={11} /> Study Resources
          </h3>
          <div className="space-y-2">
            {resources.map((r) => (
              <a
                key={r.label}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl transition-all group"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${r.color}18`, border: `1px solid ${r.color}30` }}>
                  <r.icon size={15} style={{ color: r.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium">{r.label}</p>
                  <p className="text-white/40 text-xs">{r.desc}</p>
                </div>
                <ExternalLink size={13} className="text-white/20 group-hover:text-white/60 transition-colors flex-shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Main Graph Page ──────────────────────────────────────────────────────────
export default function GalaxyPage() {
  const { docId } = useParams<{ docId: string }>()
  const navigate = useNavigate()
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const simulationRef = useRef<d3.Simulation<ConceptNode, RelationshipLink> | null>(null)

  const [nodes, setNodes] = useState<ConceptNode[]>([])
  const [links, setLinks] = useState<RelationshipLink[]>([])
  const [selected, setSelected] = useState<ConceptNode | null>(null)
  const [loading, setLoading] = useState(true)
  const [docTitle, setDocTitle] = useState('')

  // Load galaxy data
  useEffect(() => {
    if (!docId) return
    setLoading(true)
    getGalaxyData(docId)
      .then(res => {
        const data = res.data
        const conceptNodes: ConceptNode[] = (data.concepts || []).map((c: any) => ({ ...c }))
        const relLinks: RelationshipLink[] = (data.relationships || []).map((r: any) => ({
          ...r,
          source: r.source_concept_id,
          target: r.target_concept_id,
        }))
        setNodes(conceptNodes)
        setLinks(relLinks)
        if (conceptNodes.length > 0) setDocTitle(`${conceptNodes.length} concepts`)
      })
      .catch(() => toast.error('Failed to load knowledge graph'))
      .finally(() => setLoading(false))
  }, [docId])

  // Build D3 graph
  const buildGraph = useCallback(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return

    const container = containerRef.current
    const W = container.clientWidth
    const H = container.clientHeight

    // Clear previous
    d3.select(svgRef.current).selectAll('*').remove()

    const svg = d3.select(svgRef.current)
      .attr('width', W)
      .attr('height', H)

    // Zoom behaviour
    const g = svg.append('g')
    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.2, 3])
        .on('zoom', (event) => g.attr('transform', event.transform))
    )

    // Defs — glow filter
    const defs = svg.append('defs')
    const filter = defs.append('filter').attr('id', 'glow')
    filter.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'coloredBlur')
    const feMerge = filter.append('feMerge')
    feMerge.append('feMergeNode').attr('in', 'coloredBlur')
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic')

    // Arrowhead marker
    defs.append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 28)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', 'rgba(255,255,255,0.15)')

    // Clone nodes/links for D3 mutation
    const simNodes: ConceptNode[] = nodes.map(n => ({ ...n }))
    const nodeById = new Map(simNodes.map(n => [n.id, n]))

    const simLinks: RelationshipLink[] = links
      .filter(l => {
        const src = typeof l.source === 'string' ? l.source : (l.source as any)?.id
        const tgt = typeof l.target === 'string' ? l.target : (l.target as any)?.id
        return nodeById.has(src) && nodeById.has(tgt)
      })
      .map(l => ({
        ...l,
        source: typeof l.source === 'string' ? l.source : (l.source as any)?.id,
        target: typeof l.target === 'string' ? l.target : (l.target as any)?.id,
      }))

    // Force simulation
    const simulation = d3.forceSimulation<ConceptNode>(simNodes)
      .force('link', d3.forceLink<ConceptNode, RelationshipLink>(simLinks)
        .id(d => d.id)
        .distance(d => 120 + (1 - (d as RelationshipLink).strength) * 60))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide<ConceptNode>(d => getNodeRadius(d) + 12))

    simulationRef.current = simulation

    // Links
    const link = g.append('g').selectAll('line')
      .data(simLinks)
      .join('line')
      .attr('stroke', 'rgba(255,255,255,0.1)')
      .attr('stroke-width', (d: RelationshipLink) => 1 + d.strength * 2)
      .attr('marker-end', 'url(#arrow)')

    // Node groups
    const node = g.append('g').selectAll<SVGGElement, ConceptNode>('g')
      .data(simNodes)
      .join('g')
      .style('cursor', 'pointer')
      .call(
        d3.drag<SVGGElement, ConceptNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart()
            d.fx = d.x; d.fy = d.y
          })
          .on('drag', (event, d) => {
            d.fx = event.x; d.fy = event.y
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0)
            d.fx = null; d.fy = null
          })
      )

    // Outer glow ring
    node.append('circle')
      .attr('r', d => getNodeRadius(d) + 6)
      .attr('fill', 'none')
      .attr('stroke', d => getNodeColor(d))
      .attr('stroke-width', 1)
      .attr('opacity', 0.2)

    // Main circle
    node.append('circle')
      .attr('r', d => getNodeRadius(d))
      .attr('fill', d => `${getNodeColor(d)}22`)
      .attr('stroke', d => getNodeColor(d))
      .attr('stroke-width', 2)
      .attr('filter', 'url(#glow)')

    // Importance score inner fill
    node.append('circle')
      .attr('r', d => getNodeRadius(d) * 0.45)
      .attr('fill', d => `${getNodeColor(d)}55`)

    // Label background
    node.append('rect')
      .attr('rx', 6)
      .attr('ry', 6)
      .attr('fill', 'rgba(5,8,22,0.85)')
      .attr('stroke', 'rgba(255,255,255,0.06)')
      .attr('stroke-width', 1)
      .each(function(d) {
        const label = d.name.length > 20 ? d.name.slice(0, 18) + '…' : d.name
        const w = label.length * 6.5 + 16
        d3.select(this)
          .attr('x', -w / 2)
          .attr('y', getNodeRadius(d) + 5)
          .attr('width', w)
          .attr('height', 20)
      })

    // Label text
    node.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', d => getNodeRadius(d) + 18)
      .attr('font-size', '11px')
      .attr('font-family', 'Inter, sans-serif')
      .attr('font-weight', '500')
      .attr('fill', 'rgba(255,255,255,0.85)')
      .text(d => d.name.length > 20 ? d.name.slice(0, 18) + '…' : d.name)

    // Click handler
    node.on('click', (_event, d) => {
      // Find the original node (with full data)
      const original = nodes.find(n => n.id === d.id)
      setSelected(original || d)

      // Highlight selected
      node.selectAll<SVGCircleElement, ConceptNode>('circle:nth-child(2)')
        .attr('stroke-width', nd => nd.id === d.id ? 3 : 2)
        .attr('opacity', nd => nd.id === d.id ? 1 : 0.7)
    })

    // Tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y)

      node.attr('transform', d => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })
  }, [nodes, links])

  useEffect(() => {
    if (!loading) buildGraph()
    return () => { simulationRef.current?.stop() }
  }, [loading, buildGraph])

  // Rebuild on resize
  useEffect(() => {
    const ro = new ResizeObserver(() => { if (!loading) buildGraph() })
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [loading, buildGraph])

  return (
    <div className="min-h-screen bg-space-bg flex flex-col" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Top bar */}
      <nav className="flex items-center justify-between px-5 py-3 flex-shrink-0 z-20"
        style={{ background: 'rgba(5,8,22,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}
            className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-all">
            <ArrowLeft size={18} />
          </button>
          <div>
            <span className="font-display font-bold text-white text-sm">Knowledge Graph</span>
            {docTitle && <span className="ml-2 text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: 'rgba(0,229,255,0.1)', color: '#00E5FF', border: '1px solid rgba(0,229,255,0.2)' }}>
              {docTitle}
            </span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(`/chat/${docId}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: 'rgba(255,79,216,0.1)', color: '#FF4FD8', border: '1px solid rgba(255,79,216,0.2)' }}>
            <Brain size={13} /> Chat
          </button>
          <button onClick={() => navigate(`/quiz/${docId}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{ background: 'rgba(0,255,178,0.1)', color: '#00FFB2', border: '1px solid rgba(0,255,178,0.2)' }}>
            <Award size={13} /> Quiz
          </button>
        </div>
      </nav>

      {/* Graph area */}
      <div className="flex-1 relative overflow-hidden">
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
            <div className="w-14 h-14 rounded-full border-2 border-space-blue/20 border-t-space-blue animate-spin" />
            <p className="text-white/50 text-sm">Building knowledge graph...</p>
          </div>
        ) : nodes.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <BookOpen size={40} className="text-white/20" />
            <p className="text-white/40">No concepts found for this document.</p>
          </div>
        ) : (
          <div ref={containerRef} className="absolute inset-0">
            <svg ref={svgRef} className="w-full h-full" />
          </div>
        )}

        {/* Hint */}
        {!loading && nodes.length > 0 && !selected && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs text-white/30 pointer-events-none"
          >
            Click any node to explore • Scroll to zoom • Drag nodes to rearrange
          </motion.div>
        )}

        {/* Legend */}
        {!loading && nodes.length > 0 && (
          <div className="absolute top-4 left-4 p-3 rounded-xl space-y-1.5"
            style={{ background: 'rgba(5,8,22,0.85)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <p className="text-xs text-white/30 font-medium mb-2">Mastery Status</p>
            {[
              { color: '#00FFB2', label: 'Mastered' },
              { color: '#FFD700', label: 'Learning' },
              { color: '#FF4FD8', label: 'Weak' },
              { color: '#00E5FF', label: 'Not started' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-white/50">{item.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Concept Detail Panel */}
        <AnimatePresence>
          {selected && (
            <ConceptPanel
              key={selected.id}
              concept={selected}
              onClose={() => setSelected(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
