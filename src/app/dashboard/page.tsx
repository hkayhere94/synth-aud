'use client'

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '@/components/Sidebar'
import Link from 'next/link'

type DimensionScore = { score: number; explanation: string }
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
  fixes: { severity: string; issue: string; fix: string }[]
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

const DIMENSION_NAMES: Record<string, string> = {
  relevance: 'Relevance',
  differentiation: 'Differentiation',
  credibility: 'Credibility',
  human: 'Human',
  messagingHouse: 'Messaging House',
}

const DIMENSION_KEYS = ['relevance', 'differentiation', 'credibility', 'human', 'messagingHouse'] as const

function scoreColor(score: number, max: number): string {
  const pct = score / max
  if (pct >= 0.8) return '#22c55e'
  if (pct >= 0.6) return '#eab308'
  if (pct >= 0.4) return '#f97316'
  return '#ef4444'
}

function gradeColor(grade: string): string {
  const colors: Record<string, string> = { A: '#22c55e', B: '#eab308', C: '#f97316', D: '#ef4444', F: '#ef4444' }
  return colors[grade] || '#737373'
}

function getGrade(score: number, max: number): string {
  const pct = score / max
  if (pct >= 0.9) return 'A'
  if (pct >= 0.8) return 'B'
  if (pct >= 0.7) return 'C'
  if (pct >= 0.6) return 'D'
  return 'F'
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

type PersonaStats = {
  name: string
  emoji: string
  count: number
  avgScore: number
  recentScores: number[]
  grades: Record<string, number>
  mostCommonGrade: string
}

type DimensionStats = {
  key: string
  name: string
  avgScore: number
  highestPersona: string
  lowestPersona: string
}

export default function DashboardPage() {
  const [evaluations, setEvaluations] = useState<StoredEvaluation[]>([])
  const [loading, setLoading] = useState(true)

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

  // Compute analytics
  const totalEvals = evaluations.length
  const avgScore = totalEvals > 0
    ? Math.round((evaluations.reduce((sum, e) => sum + e.overallScore, 0) / totalEvals) * 10) / 10
    : 0

  // Persona stats
  const personaMap = new Map<string, StoredEvaluation[]>()
  for (const e of evaluations) {
    const key = e.personaName
    if (!personaMap.has(key)) personaMap.set(key, [])
    personaMap.get(key)!.push(e)
  }

  const personaStats: PersonaStats[] = Array.from(personaMap.entries()).map(([name, evals]) => {
    const avg = Math.round((evals.reduce((s, e) => s + e.overallScore, 0) / evals.length) * 10) / 10
    const sorted = [...evals].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    const recentScores = sorted.slice(0, 5).map(e => e.overallScore)
    const grades: Record<string, number> = {}
    for (const e of evals) {
      grades[e.overallGrade] = (grades[e.overallGrade] || 0) + 1
    }
    const mostCommonGrade = Object.entries(grades).sort((a, b) => b[1] - a[1])[0]?.[0] || '-'
    return {
      name,
      emoji: evals[0].personaEmoji,
      count: evals.length,
      avgScore: avg,
      recentScores,
      grades,
      mostCommonGrade,
    }
  })

  const bestPersona = personaStats.length > 0
    ? personaStats.reduce((best, p) => p.avgScore > best.avgScore ? p : best)
    : null
  const worstPersona = personaStats.length > 0
    ? personaStats.reduce((worst, p) => p.avgScore < worst.avgScore ? p : worst)
    : null

  // Dimension stats
  const dimensionStats: DimensionStats[] = DIMENSION_KEYS.map(key => {
    const allScores: { score: number; persona: string }[] = []
    for (const e of evaluations) {
      const result = e.result as EvalResult
      if (result?.dimensions?.[key]) {
        allScores.push({ score: result.dimensions[key].score, persona: e.personaName })
      }
    }
    const avg = allScores.length > 0
      ? Math.round((allScores.reduce((s, d) => s + d.score, 0) / allScores.length) * 100) / 100
      : 0

    // Per-persona average for this dimension
    const personaDimAvg = new Map<string, { sum: number; count: number }>()
    for (const s of allScores) {
      if (!personaDimAvg.has(s.persona)) personaDimAvg.set(s.persona, { sum: 0, count: 0 })
      const entry = personaDimAvg.get(s.persona)!
      entry.sum += s.score
      entry.count++
    }
    let highestPersona = '-'
    let lowestPersona = '-'
    let highestAvg = -1
    let lowestAvg = 6
    for (const [persona, data] of personaDimAvg.entries()) {
      const pAvg = data.sum / data.count
      if (pAvg > highestAvg) { highestAvg = pAvg; highestPersona = persona }
      if (pAvg < lowestAvg) { lowestAvg = pAvg; lowestPersona = persona }
    }

    return {
      key,
      name: DIMENSION_NAMES[key],
      avgScore: avg,
      highestPersona,
      lowestPersona,
    }
  }).sort((a, b) => b.avgScore - a.avgScore)

  // Grade distribution
  const gradeDist: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 }
  for (const e of evaluations) {
    const g = e.overallGrade
    if (g in gradeDist) gradeDist[g]++
  }
  const gradeEntries = Object.entries(gradeDist)
  const maxGradeCount = Math.max(...gradeEntries.map(([, c]) => c), 1)

  // Recent activity
  const recentEvals = [...evaluations]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 10)

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        <div className="px-8 py-5 border-b border-border-subtle shrink-0">
          <h1 className="text-2xl font-black text-white">Analytics Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">Aggregate insights from all your messaging evaluations</p>
        </div>

        <div className="px-8 py-6 max-w-5xl w-full mx-auto">
          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="w-6 h-6 border-2 border-brand-primary border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Empty State */}
          {!loading && totalEvals === 0 && (
            <div className="bg-bg-surface rounded-[24px] border border-border-subtle p-12 text-center">
              <div className="text-4xl mb-4">
                <svg className="w-12 h-12 mx-auto text-text-tertiary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 20V10M12 20V4M6 20v-6" />
                </svg>
              </div>
              <h3 className="text-lg font-black text-white mb-2">No data yet</h3>
              <p className="text-sm text-text-secondary mb-6">Run some evaluations to see your analytics here.</p>
              <Link
                href="/"
                className="inline-block bg-brand-primary text-black font-extrabold px-6 py-3 rounded-xl hover:bg-brand-primary-dark transition-all no-underline"
              >
                Start Testing
              </Link>
            </div>
          )}

          {!loading && totalEvals > 0 && (
            <div className="space-y-8">
              {/* A. Summary Stats Bar */}
              <section>
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4">Summary</h2>
                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-bg-surface rounded-2xl border border-border-subtle p-5">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-2">Total Evaluations</p>
                    <p className="text-3xl font-black text-white">{totalEvals}</p>
                  </div>
                  <div className="bg-bg-surface rounded-2xl border border-border-subtle p-5">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-2">Average Score</p>
                    <p className="text-3xl font-black" style={{ color: scoreColor(avgScore, 25) }}>
                      {avgScore}<span className="text-base font-bold text-text-tertiary">/25</span>
                    </p>
                  </div>
                  <div className="bg-bg-surface rounded-2xl border border-border-subtle p-5">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-2">Best Persona</p>
                    <p className="text-lg font-black text-white">
                      {bestPersona ? `${bestPersona.emoji} ${bestPersona.name}` : '-'}
                    </p>
                    {bestPersona && (
                      <p className="text-sm font-bold mt-1" style={{ color: scoreColor(bestPersona.avgScore, 25) }}>
                        avg {bestPersona.avgScore}/25
                      </p>
                    )}
                  </div>
                  <div className="bg-bg-surface rounded-2xl border border-border-subtle p-5">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-2">Worst Persona</p>
                    <p className="text-lg font-black text-white">
                      {worstPersona ? `${worstPersona.emoji} ${worstPersona.name}` : '-'}
                    </p>
                    {worstPersona && (
                      <p className="text-sm font-bold mt-1" style={{ color: scoreColor(worstPersona.avgScore, 25) }}>
                        avg {worstPersona.avgScore}/25
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* B. Persona Performance Grid */}
              <section>
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4">Persona Performance</h2>
                <div className="grid grid-cols-4 gap-4">
                  {personaStats.map((p) => {
                    const color = scoreColor(p.avgScore, 25)
                    return (
                      <div key={p.name} className="bg-bg-surface rounded-2xl border border-border-subtle p-5 flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{p.emoji}</span>
                          <span className="text-sm font-black text-white truncate">{p.name}</span>
                        </div>
                        <p className="text-xs text-text-tertiary font-bold">{p.count} evaluation{p.count !== 1 ? 's' : ''}</p>
                        <div>
                          <span className="text-2xl font-black" style={{ color }}>
                            {p.avgScore}
                          </span>
                          <span className="text-sm font-bold text-text-tertiary">/25 avg</span>
                        </div>
                        {/* Mini bar chart - last 5 scores */}
                        <div className="flex items-end gap-1 h-10">
                          {p.recentScores.map((score, i) => {
                            const heightPct = (score / 25) * 100
                            return (
                              <div
                                key={i}
                                className="flex-1 rounded-sm min-w-0"
                                style={{
                                  height: `${heightPct}%`,
                                  backgroundColor: scoreColor(score, 25),
                                  opacity: 0.8,
                                }}
                                title={`${score}/25`}
                              />
                            )
                          })}
                          {/* Fill empty slots if fewer than 5 */}
                          {Array.from({ length: Math.max(0, 5 - p.recentScores.length) }).map((_, i) => (
                            <div key={`empty-${i}`} className="flex-1 h-1 rounded-sm bg-border-subtle" />
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-text-tertiary font-bold">Most common:</span>
                          <span
                            className="text-xs font-black px-2 py-0.5 rounded-md"
                            style={{
                              backgroundColor: `${gradeColor(p.mostCommonGrade)}20`,
                              color: gradeColor(p.mostCommonGrade),
                            }}
                          >
                            {p.mostCommonGrade}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* C. Dimension Leaderboard */}
              <section>
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4">Dimension Leaderboard</h2>
                <div className="bg-bg-surface rounded-2xl border border-border-subtle overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border-subtle">
                        <th className="text-left text-[11px] font-extrabold uppercase tracking-widest text-text-tertiary px-5 py-3">Dimension</th>
                        <th className="text-left text-[11px] font-extrabold uppercase tracking-widest text-text-tertiary px-5 py-3">Avg Score</th>
                        <th className="text-left text-[11px] font-extrabold uppercase tracking-widest text-text-tertiary px-5 py-3">Highest Scorer</th>
                        <th className="text-left text-[11px] font-extrabold uppercase tracking-widest text-text-tertiary px-5 py-3">Lowest Scorer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dimensionStats.map((d) => {
                        const barWidth = (d.avgScore / 5) * 100
                        const color = scoreColor(d.avgScore, 5)
                        return (
                          <tr key={d.key} className="border-b border-border-subtle last:border-0 hover:bg-bg-surface-hover transition-colors">
                            <td className="px-5 py-4 text-sm font-bold text-white">{d.name}</td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-black" style={{ color }}>{d.avgScore.toFixed(1)}</span>
                                <div className="w-24 h-2 bg-border-subtle rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{ width: `${barWidth}%`, backgroundColor: color }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-sm text-text-secondary">{d.highestPersona}</td>
                            <td className="px-5 py-4 text-sm text-text-secondary">{d.lowestPersona}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-text-tertiary mt-2 italic">
                  Your content is generally strongest on {dimensionStats[0]?.name || '-'} but weakest on {dimensionStats[dimensionStats.length - 1]?.name || '-'}.
                </p>
              </section>

              {/* D. Score Distribution */}
              <section>
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4">Score Distribution</h2>
                <div className="bg-bg-surface rounded-2xl border border-border-subtle p-5 space-y-3">
                  {gradeEntries.map(([grade, count]) => {
                    const pct = totalEvals > 0 ? Math.round((count / totalEvals) * 100) : 0
                    const barWidth = (count / maxGradeCount) * 100
                    const color = gradeColor(grade)
                    return (
                      <div key={grade} className="flex items-center gap-3">
                        <span
                          className="w-8 text-center text-sm font-black px-1.5 py-0.5 rounded-md shrink-0"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          {grade}
                        </span>
                        <div className="flex-1 h-6 bg-bg-surface-hover rounded-lg overflow-hidden">
                          <div
                            className="h-full rounded-lg transition-all"
                            style={{ width: `${barWidth}%`, backgroundColor: color, opacity: 0.7 }}
                          />
                        </div>
                        <span className="text-xs font-bold text-text-secondary w-20 text-right shrink-0">
                          {count} ({pct}%)
                        </span>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* E. Recent Activity Feed */}
              <section>
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4">Recent Activity</h2>
                <div className="bg-bg-surface rounded-2xl border border-border-subtle overflow-hidden">
                  {recentEvals.map((e, i) => {
                    const color = gradeColor(e.overallGrade)
                    const sColor = scoreColor(e.overallScore, 25)
                    return (
                      <Link
                        key={e.id}
                        href="/history"
                        className={`flex items-center gap-4 px-5 py-3.5 hover:bg-bg-surface-hover transition-colors no-underline ${
                          i < recentEvals.length - 1 ? 'border-b border-border-subtle' : ''
                        }`}
                      >
                        <span className="text-xs text-text-tertiary w-16 shrink-0">{timeAgo(e.timestamp)}</span>
                        <span className="text-lg shrink-0">{e.personaEmoji}</span>
                        <span className="text-sm font-bold text-white truncate w-32 shrink-0">{e.personaName}</span>
                        <span
                          className="text-xs font-black px-2 py-0.5 rounded-md shrink-0"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          {e.overallGrade}
                        </span>
                        <span className="text-xs font-bold shrink-0" style={{ color: sColor }}>
                          {e.overallScore}/25
                        </span>
                        <span className="text-xs text-text-tertiary truncate flex-1 min-w-0">
                          {e.content.slice(0, 50)}{e.content.length > 50 ? '...' : ''}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
