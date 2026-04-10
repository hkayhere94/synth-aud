'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '@/components/Sidebar'

type StoredInsight = {
  id: string
  timestamp: string
  personaId: string
  personaName: string
  type: 'reaction' | 'fix' | 'rewrite' | 'strategy'
  text: string
  source: string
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

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  reaction: { bg: '#3b82f620', text: '#3b82f6' },
  fix: { bg: '#ef444420', text: '#ef4444' },
  rewrite: { bg: '#22c55e20', text: '#22c55e' },
  strategy: { bg: '#a855f720', text: '#a855f7' },
}

const TYPE_LABELS: Record<string, string> = {
  reaction: 'Reaction',
  fix: 'Fix',
  rewrite: 'Rewrite',
  strategy: 'Strategy',
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<StoredInsight[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<string>('all')
  const [filterPersona, setFilterPersona] = useState<string>('all')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const fetchInsights = useCallback(async () => {
    try {
      const res = await fetch('/api/insights')
      const data = await res.json()
      setInsights(data)
    } catch {
      console.error('Failed to fetch insights')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchInsights()
  }, [fetchInsights])

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/insights?id=${id}`, { method: 'DELETE' })
      setInsights(prev => prev.filter(i => i.id !== id))
      setDeleteConfirmId(null)
    } catch {
      console.error('Failed to delete insight')
    }
  }

  const personaNames = Array.from(new Set(insights.map(i => i.personaName)))

  let filtered = insights
  if (filterType !== 'all') {
    filtered = filtered.filter(i => i.type === filterType)
  }
  if (filterPersona !== 'all') {
    filtered = filtered.filter(i => i.personaName === filterPersona)
  }

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        <div className="px-8 py-5 border-b border-border-subtle shrink-0">
          <h1 className="text-2xl font-black text-white">Saved Insights</h1>
          <p className="text-sm text-text-secondary mt-1">Bookmarked reactions, fixes, rewrites, and strategies from your evaluations</p>
        </div>

        <div className="px-8 py-6 max-w-5xl w-full mx-auto">
          {/* Controls */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary">Type</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-bg-surface border border-border-subtle rounded-xl px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary"
              >
                <option value="all">All Types</option>
                <option value="reaction">Reaction</option>
                <option value="fix">Fix</option>
                <option value="rewrite">Rewrite</option>
                <option value="strategy">Strategy</option>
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
              {filtered.length} insight{filtered.length !== 1 ? 's' : ''}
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
              <div className="text-4xl mb-4">💡</div>
              <h3 className="text-lg font-black text-white mb-2">No saved insights yet</h3>
              <p className="text-sm text-text-secondary">
                Save reactions, fixes, or rewrites from evaluations to build your insight library.
              </p>
            </div>
          )}

          {/* Insight cards grid */}
          <div className="grid grid-cols-2 gap-4">
            {filtered.map((insight) => {
              const typeColor = TYPE_COLORS[insight.type] || TYPE_COLORS.reaction
              const isConfirmingDelete = deleteConfirmId === insight.id

              return (
                <div
                  key={insight.id}
                  className="bg-bg-surface rounded-2xl border border-border-subtle p-5 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className="text-[11px] font-extrabold uppercase px-3 py-1 rounded-full"
                      style={{ backgroundColor: typeColor.bg, color: typeColor.text }}
                    >
                      {TYPE_LABELS[insight.type] || insight.type}
                    </span>
                    <span className="text-[11px] text-text-tertiary">{timeAgo(insight.timestamp)}</span>
                  </div>

                  <p className="text-sm text-text-primary leading-relaxed mb-4 flex-1">
                    {insight.text}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-text-secondary shrink-0">{insight.personaName}</span>
                      {insight.source && (
                        <span className="text-[11px] text-text-tertiary truncate">
                          &middot; {insight.source.slice(0, 50)}{insight.source.length > 50 ? '...' : ''}
                        </span>
                      )}
                    </div>
                    {!isConfirmingDelete ? (
                      <button
                        onClick={() => setDeleteConfirmId(insight.id)}
                        className="text-xs font-bold text-text-tertiary hover:text-red-400 transition-colors shrink-0 ml-2"
                      >
                        Delete
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <button
                          onClick={() => handleDelete(insight.id)}
                          className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          className="text-xs font-bold text-text-tertiary hover:text-text-secondary transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </main>
    </>
  )
}
