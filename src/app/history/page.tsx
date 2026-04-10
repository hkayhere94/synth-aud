'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '@/components/Sidebar'
import Link from 'next/link'

type DimensionScore = { score: number; explanation: string }
type Fix = { severity: string; issue: string; fix: string }
type EvalResult = {
  overallScore: number
  overallGrade: string
  firstReaction: string
  dimensions: {
    relevance: DimensionScore
    differentiation: DimensionScore
    credibility: DimensionScore
    human: DimensionScore
    messagingHouse: DimensionScore
  }
  fixes: Fix[]
  howToWin: string
  rewrites: { quickFix: string; standOut: string; plainEnglish: string }
}

type StoredEvaluation = {
  id: string
  timestamp: string
  personaId: string
  personaName: string
  personaEmoji: string
  mission: string
  funnelStage: string
  content: string
  contentFull: string
  overallScore: number
  overallGrade: string
  result: EvalResult
}

function timeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function GradeBadge({ grade }: { grade: string }) {
  const colors: Record<string, string> = { A: '#22c55e', B: '#eab308', C: '#f97316', D: '#ef4444', F: '#ef4444' }
  const c = colors[grade] || '#737373'
  return (
    <span
      className="text-lg font-black px-3 py-1 rounded-lg"
      style={{ backgroundColor: `${c}20`, color: c }}
    >
      {grade}
    </span>
  )
}

function ScoreBadge({ score, max }: { score: number; max: number }) {
  const pct = score / max
  const color = pct >= 0.8 ? '#22c55e' : pct >= 0.6 ? '#eab308' : pct >= 0.4 ? '#f97316' : '#ef4444'
  return (
    <span className="text-sm font-black px-2.5 py-1 rounded-lg" style={{ backgroundColor: `${color}20`, color }}>
      {score}/{max}
    </span>
  )
}

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    critical: { bg: '#ef444420', text: '#ef4444' },
    moderate: { bg: '#a855f720', text: '#a855f7' },
    low: { bg: '#3b82f620', text: '#3b82f6' },
  }
  const c = colors[severity] || colors.low
  return (
    <span className="text-[11px] font-extrabold uppercase px-3 py-1 rounded-full" style={{ backgroundColor: c.bg, color: c.text }}>
      {severity}
    </span>
  )
}

const DIMENSION_NAMES: Record<string, string> = {
  relevance: 'Relevance',
  differentiation: 'Differentiation',
  credibility: 'Credibility',
  human: 'Human',
  messagingHouse: 'Messaging House',
}

type SortMode = 'date' | 'score-high' | 'score-low' | 'persona'

export default function HistoryPage() {
  const [evaluations, setEvaluations] = useState<StoredEvaluation[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sortMode, setSortMode] = useState<SortMode>('date')
  const [filterPersona, setFilterPersona] = useState<string>('all')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const fetchEvaluations = useCallback(async () => {
    try {
      const res = await fetch('/api/history')
      const data = await res.json()
      setEvaluations(data)
    } catch {
      console.error('Failed to fetch evaluations')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchEvaluations()
  }, [fetchEvaluations])

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/history?id=${id}`, { method: 'DELETE' })
      setEvaluations(prev => prev.filter(e => e.id !== id))
      setDeleteConfirmId(null)
    } catch {
      console.error('Failed to delete evaluation')
    }
  }

  // Get unique persona names for filter
  const personaNames = Array.from(new Set(evaluations.map(e => e.personaName)))

  // Filter
  let filtered = filterPersona === 'all'
    ? evaluations
    : evaluations.filter(e => e.personaName === filterPersona)

  // Sort
  filtered = [...filtered].sort((a, b) => {
    switch (sortMode) {
      case 'score-high': return b.overallScore - a.overallScore
      case 'score-low': return a.overallScore - b.overallScore
      case 'persona': return a.personaName.localeCompare(b.personaName)
      default: return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    }
  })

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        <div className="px-8 py-5 border-b border-border-subtle shrink-0">
          <h1 className="text-2xl font-black text-white">Evaluation History</h1>
          <p className="text-sm text-text-secondary mt-1">All your messaging tests in one place</p>
        </div>

        <div className="px-8 py-6 max-w-5xl w-full mx-auto">
          {/* Controls */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary">Sort</label>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="bg-bg-surface border border-border-subtle rounded-xl px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
              >
                <option value="date">Newest first</option>
                <option value="score-high">Highest score</option>
                <option value="score-low">Lowest score</option>
                <option value="persona">By persona</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary">Persona</label>
              <select
                value={filterPersona}
                onChange={(e) => setFilterPersona(e.target.value)}
                className="bg-bg-surface border border-border-subtle rounded-xl px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
              >
                <option value="all">All Personas</option>
                {personaNames.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <span className="text-xs text-text-tertiary ml-auto">
              {filtered.length} evaluation{filtered.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Empty state */}
          {!loading && filtered.length === 0 && (
            <div className="bg-bg-surface rounded-[24px] border border-border-subtle p-12 text-center">
              <div className="text-4xl mb-4">📋</div>
              <h3 className="text-lg font-black text-white mb-2">No evaluations yet</h3>
              <p className="text-sm text-text-secondary mb-6">Test some messaging to see results here.</p>
              <Link
                href="/"
                className="inline-block bg-brand-primary text-black font-extrabold px-6 py-3 rounded-xl hover:bg-brand-primary-dark transition-all no-underline"
              >
                Start Testing
              </Link>
            </div>
          )}

          {/* Evaluation cards */}
          <div className="space-y-4">
            {filtered.map((evaluation) => {
              const isExpanded = expandedId === evaluation.id
              const isConfirmingDelete = deleteConfirmId === evaluation.id
              const result = evaluation.result as EvalResult

              return (
                <div
                  key={evaluation.id}
                  className="bg-bg-surface rounded-2xl border border-border-subtle overflow-hidden"
                >
                  {/* Card header */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : evaluation.id)}
                    className="w-full px-6 py-5 flex items-center gap-4 text-left hover:bg-bg-surface-hover transition-colors"
                  >
                    <span className="text-2xl shrink-0">{evaluation.personaEmoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-sm font-black text-white">{evaluation.personaName}</span>
                        <GradeBadge grade={evaluation.overallGrade} />
                        <ScoreBadge score={evaluation.overallScore} max={25} />
                      </div>
                      <div className="flex items-center gap-3 mb-1.5">
                        <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary">
                          {evaluation.mission}
                        </span>
                        <span className="text-[11px] font-bold text-text-tertiary uppercase">
                          {evaluation.funnelStage}
                        </span>
                      </div>
                      <p className="text-xs text-text-tertiary truncate">
                        {evaluation.content.slice(0, 100)}{evaluation.content.length > 100 ? '...' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-text-tertiary">{timeAgo(evaluation.timestamp)}</span>
                      <svg
                        className={`w-4 h-4 text-text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && result && (
                    <div className="px-6 pb-6 border-t border-border-subtle pt-5 space-y-6">
                      {/* First reaction */}
                      <div className="bg-bg-surface-hover rounded-2xl p-5 border-l-2 border-brand-primary">
                        <h4 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">First Reaction</h4>
                        <p className="text-sm text-text-primary italic leading-relaxed">
                          &ldquo;{result.firstReaction}&rdquo;
                        </p>
                      </div>

                      {/* Dimensions */}
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-3">RDCH+M Breakdown</h4>
                        <div className="grid grid-cols-3 gap-3">
                          {result.dimensions && Object.entries(result.dimensions).map(([key, dim]) => (
                            <div key={key} className="bg-bg-surface-hover rounded-xl p-4 border border-border-subtle">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-xs font-bold text-white">{DIMENSION_NAMES[key] || key}</h5>
                                <ScoreBadge score={dim.score} max={5} />
                              </div>
                              <p className="text-[11px] text-text-secondary leading-relaxed">{dim.explanation}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Fixes */}
                      {result.fixes && result.fixes.length > 0 && (
                        <div>
                          <h4 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-3">Fix These First</h4>
                          <div className="space-y-3">
                            {result.fixes.map((fix, i) => (
                              <div key={i} className="bg-bg-surface-hover rounded-xl p-4 border border-border-subtle">
                                <div className="mb-2"><SeverityBadge severity={fix.severity} /></div>
                                <p className="text-xs text-text-secondary mb-1">{fix.issue}</p>
                                <p className="text-xs text-text-primary">
                                  <span className="text-brand-primary font-bold mr-1">*</span>{fix.fix}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-3 pt-2">
                        <Link
                          href={`/evaluate/${evaluation.personaId}?content=${encodeURIComponent(evaluation.contentFull || evaluation.content)}`}
                          className="bg-brand-primary text-black font-extrabold text-sm px-5 py-2.5 rounded-xl hover:bg-brand-primary-dark transition-all no-underline"
                        >
                          Re-test
                        </Link>
                        {!isConfirmingDelete ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(evaluation.id) }}
                            className="text-sm font-bold text-text-tertiary hover:text-red-400 px-4 py-2.5 rounded-xl border border-border-subtle hover:border-red-400/30 transition-all"
                          >
                            Delete
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(evaluation.id) }}
                              className="text-sm font-bold text-red-400 px-4 py-2.5 rounded-xl border border-red-400/30 bg-red-400/10 hover:bg-red-400/20 transition-all"
                            >
                              Confirm Delete
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(null) }}
                              className="text-sm font-bold text-text-tertiary px-4 py-2.5 rounded-xl border border-border-subtle hover:border-text-tertiary transition-all"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </main>
    </>
  )
}
