'use client'

import { useState, useMemo } from 'react'
import Sidebar from '@/components/Sidebar'
import { personas } from '@/lib/personas'
import { MISSION_LABELS, FUNNEL_LABELS, Mission, FunnelStage } from '@/lib/prompts/evaluate'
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

type PersonaResult = {
  personaId: string
  result: EvalResult | null
  loading: boolean
  error: boolean
}

const DIMENSION_KEYS = ['relevance', 'differentiation', 'credibility', 'human', 'messagingHouse'] as const
type DimensionKey = typeof DIMENSION_KEYS[number]

const DIMENSION_NAMES: Record<DimensionKey, string> = {
  relevance: 'Relevance',
  differentiation: 'Differentiation',
  credibility: 'Credibility',
  human: 'Human',
  messagingHouse: 'Messaging House',
}

const DIMENSION_SHORT: Record<DimensionKey, string> = {
  relevance: 'R',
  differentiation: 'D',
  credibility: 'C',
  human: 'H',
  messagingHouse: 'M',
}

function scoreColor(score: number, max: number): string {
  const pct = score / max
  if (pct >= 0.8) return '#22c55e'
  if (pct >= 0.6) return '#eab308'
  if (pct >= 0.4) return '#f97316'
  return '#ef4444'
}

function ScoreBadge({ score, max }: { score: number; max: number }) {
  const color = scoreColor(score, max)
  return (
    <span className="text-sm font-black px-2.5 py-1 rounded-lg" style={{ backgroundColor: `${color}20`, color }}>
      {score}/{max}
    </span>
  )
}

function GradeBadge({ grade, size = 'lg' }: { grade: string; size?: 'sm' | 'lg' }) {
  const colors: Record<string, string> = { A: '#22c55e', B: '#eab308', C: '#f97316', D: '#ef4444', F: '#ef4444' }
  const c = colors[grade] || '#737373'
  return (
    <span
      className={`font-black ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}
      style={{ color: c }}
    >
      {grade}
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

function HeatmapCell({ score }: { score: number }) {
  const color = scoreColor(score, 5)
  const intensity = Math.round((score / 5) * 100)
  return (
    <div
      className="flex items-center justify-center rounded-xl h-12 w-full font-black text-sm transition-all"
      style={{
        backgroundColor: `${color}${Math.max(15, Math.round(intensity * 0.4)).toString(16).padStart(2, '0')}`,
        color,
        boxShadow: score >= 4 ? `0 0 12px ${color}30` : 'none',
      }}
    >
      {score}/5
    </div>
  )
}

function LoadingPulse({ personaName, emoji }: { personaName: string; emoji: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-bg-surface rounded-xl border border-border-subtle animate-pulse">
      <span className="text-lg">{emoji}</span>
      <span className="text-sm text-text-secondary">Evaluating as {personaName}...</span>
      <div className="ml-auto flex gap-1">
        <div className="w-2 h-2 rounded-full bg-brand-primary animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-brand-primary animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-brand-primary animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

export default function EvaluateAllPage() {
  const [mission, setMission] = useState<Mission>('stand-out')
  const [funnelStage, setFunnelStage] = useState<FunnelStage>('mofu')
  const [content, setContent] = useState('')
  const [urlInput, setUrlInput] = useState('')
  const [urlLoading, setUrlLoading] = useState(false)
  const [personaResults, setPersonaResults] = useState<PersonaResult[]>([])
  const [hasRun, setHasRun] = useState(false)
  const [expandedPersona, setExpandedPersona] = useState<string | null>(null)

  const handleFetchUrl = async () => {
    if (!urlInput.trim() || urlLoading) return
    setUrlLoading(true)
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput.trim() }),
      })
      const data = await res.json()
      if (data.error) {
        alert(`Failed to fetch: ${data.error}`)
      } else {
        setContent(data.text || '')
      }
    } catch {
      alert('Failed to fetch URL')
    } finally {
      setUrlLoading(false)
    }
  }

  const allDone = personaResults.length === 4 && personaResults.every(pr => !pr.loading)
  const anyLoading = personaResults.some(pr => pr.loading)
  const completedResults = personaResults.filter(pr => pr.result !== null)

  const handleRunAll = async () => {
    if (!content.trim() || anyLoading) return
    setHasRun(true)
    setExpandedPersona(null)

    const initial: PersonaResult[] = personas.map(p => ({
      personaId: p.id,
      result: null,
      loading: true,
      error: false,
    }))
    setPersonaResults(initial)

    // Fire all 4 API calls in parallel
    const promises = personas.map(async (persona) => {
      try {
        const res = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ personaId: persona.id, mission, funnelStage, content }),
        })
        const data = await res.json()
        setPersonaResults(prev =>
          prev.map(pr =>
            pr.personaId === persona.id
              ? { ...pr, result: data, loading: false }
              : pr
          )
        )
      } catch {
        setPersonaResults(prev =>
          prev.map(pr =>
            pr.personaId === persona.id
              ? { ...pr, loading: false, error: true }
              : pr
          )
        )
      }
    })

    await Promise.allSettled(promises)
  }

  const handleReset = () => {
    setHasRun(false)
    setPersonaResults([])
    setContent('')
    setExpandedPersona(null)
  }

  // ── Consensus Analysis ──
  const consensus = useMemo(() => {
    const finished = personaResults.filter(pr => pr.result)
    if (finished.length < 2) return null

    const results = finished.map(pr => ({
      persona: personas.find(p => p.id === pr.personaId)!,
      result: pr.result!,
    }))

    // Agreement & divergence per dimension
    const agree: string[] = []
    const diverge: { dimension: string; spread: number; high: string; low: string }[] = []

    for (const key of DIMENSION_KEYS) {
      const scores = results.map(r => ({
        name: r.persona.name,
        score: r.result.dimensions[key].score,
      }))
      const maxScore = Math.max(...scores.map(s => s.score))
      const minScore = Math.min(...scores.map(s => s.score))
      const spread = maxScore - minScore

      if (scores.every(s => s.score >= 4)) {
        agree.push(`${DIMENSION_NAMES[key]} (all scored 4+)`)
      } else if (scores.every(s => s.score <= 2)) {
        agree.push(`${DIMENSION_NAMES[key]} (all scored 2 or below)`)
      }

      if (spread >= 2) {
        const high = scores.find(s => s.score === maxScore)!.name
        const low = scores.find(s => s.score === minScore)!.name
        diverge.push({ dimension: DIMENSION_NAMES[key], spread, high, low })
      }
    }

    diverge.sort((a, b) => b.spread - a.spread)

    // Weakest link
    const sorted = [...results].sort((a, b) => a.result.overallScore - b.result.overallScore)
    const weakest = sorted[0]
    const strongest = sorted[sorted.length - 1]

    // Find weakest persona's worst dimension
    let worstDim: DimensionKey = DIMENSION_KEYS[0]
    let worstScore = 5
    for (const key of DIMENSION_KEYS) {
      if (weakest.result.dimensions[key].score < worstScore) {
        worstScore = weakest.result.dimensions[key].score
        worstDim = key
      }
    }

    return { agree, diverge, weakest, strongest, worstDim, worstDimName: DIMENSION_NAMES[worstDim] }
  }, [personaResults])

  const showResults = hasRun

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        {/* Header */}
        <div className="px-8 py-5 border-b border-border-subtle flex items-center gap-3 shrink-0">
          <Link href="/" className="text-text-tertiary hover:text-text-secondary text-sm no-underline">&larr; Back</Link>
          <div className="flex items-center gap-3 ml-4">
            <div className="w-10 h-10 rounded-xl bg-brand-primary flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Evaluate All Personas</h2>
              <p className="text-xs text-text-secondary">Test your content against the entire buying group</p>
            </div>
          </div>
        </div>

        <div className="px-8 py-8 max-w-6xl w-full mx-auto">
          {/* Tip */}
          <div className="bg-bg-surface border border-border-subtle rounded-2xl px-5 py-4 mb-8 text-sm text-text-secondary">
            <span className="text-brand-primary font-bold mr-2">*</span>
            Run your content against all 4 personas at once. See where the buying group aligns, where they diverge, and which persona is hardest to convince.
          </div>

          {/* Input form */}
          {!showResults && (
            <>
              <div className="mb-6">
                <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                  First things first &mdash; what&apos;s the mission?
                </label>
                <select
                  value={mission}
                  onChange={(e) => setMission(e.target.value as Mission)}
                  className="w-full bg-bg-surface border border-border-subtle rounded-xl px-4 py-3 text-sm text-text-primary outline-none focus:border-brand-primary"
                >
                  {Object.entries(MISSION_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                  Funnel Stage
                </label>
                <div className="flex gap-3">
                  {(Object.entries(FUNNEL_LABELS) as [FunnelStage, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setFunnelStage(key)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                        funnelStage === key
                          ? 'bg-brand-primary text-black border-brand-primary'
                          : 'bg-bg-surface text-text-secondary border-border-subtle hover:border-text-tertiary'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                  Alright, drop your content &mdash;
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste your messaging, headline, email copy, landing page text..."
                  className="w-full bg-bg-surface border border-border-subtle rounded-xl px-5 py-4 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-brand-primary resize-none min-h-[160px]"
                  rows={6}
                />
              </div>

              <div className="mb-6">
                <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                  Or fetch from URL
                </label>
                <div className="flex gap-3">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/landing-page"
                    className="grow bg-bg-surface border border-border-subtle rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-brand-primary"
                  />
                  <button
                    onClick={handleFetchUrl}
                    disabled={urlLoading || !urlInput.trim()}
                    className={`px-6 py-3 rounded-xl text-sm font-bold border transition-all ${
                      urlLoading || !urlInput.trim()
                        ? 'border-border-subtle bg-bg-surface text-text-tertiary cursor-not-allowed'
                        : 'border-brand-primary bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20'
                    }`}
                  >
                    {urlLoading ? 'Fetching...' : 'Fetch'}
                  </button>
                </div>
              </div>

              <button
                onClick={handleRunAll}
                disabled={anyLoading || !content.trim()}
                className="w-full bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all disabled:opacity-40"
              >
                Run All Personas
              </button>
            </>
          )}

          {/* Results */}
          {showResults && (
            <div className="space-y-8">
              {/* ── Progress / Loading States ── */}
              {anyLoading && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> Evaluating across all personas
                  </h3>
                  <div className="space-y-3">
                    {personaResults.map(pr => {
                      const persona = personas.find(p => p.id === pr.personaId)!
                      if (pr.loading) {
                        return <LoadingPulse key={pr.personaId} personaName={persona.name} emoji={persona.emoji} />
                      }
                      if (pr.result) {
                        return (
                          <div key={pr.personaId} className="flex items-center gap-3 px-4 py-3 bg-bg-surface rounded-xl border border-border-subtle">
                            <span className="text-lg">{persona.emoji}</span>
                            <span className="text-sm text-text-primary font-bold">{persona.name}</span>
                            <span className="ml-auto flex items-center gap-2">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <ScoreBadge score={pr.result.overallScore} max={25} />
                            </span>
                          </div>
                        )
                      }
                      if (pr.error) {
                        return (
                          <div key={pr.personaId} className="flex items-center gap-3 px-4 py-3 bg-bg-surface rounded-xl border border-red-500/30">
                            <span className="text-lg">{persona.emoji}</span>
                            <span className="text-sm text-red-400 font-bold">{persona.name} &mdash; Failed</span>
                          </div>
                        )
                      }
                      return null
                    })}
                  </div>
                </div>
              )}

              {/* ── 1. Consensus Overview Bar ── */}
              {completedResults.length >= 2 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> Consensus Overview
                  </h3>
                  <div className="grid grid-cols-4 gap-4">
                    {personaResults.map(pr => {
                      const persona = personas.find(p => p.id === pr.personaId)!
                      const isColored = persona.colorHex !== '#121212'

                      if (!pr.result) {
                        return (
                          <div key={pr.personaId} className="bg-bg-surface rounded-[24px] p-5 border border-border-subtle opacity-50">
                            <div className="flex items-center gap-2 mb-3">
                              <span
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
                                style={{ backgroundColor: isColored ? persona.colorHex : '#222' }}
                              >
                                {persona.emoji}
                              </span>
                              <span className="text-sm font-bold text-text-secondary truncate">{persona.name.split('/')[0].trim()}</span>
                            </div>
                            <p className="text-xs text-text-tertiary">{pr.loading ? 'Evaluating...' : 'Failed'}</p>
                          </div>
                        )
                      }

                      const isHighest = consensus?.strongest.persona.id === persona.id
                      const isLowest = consensus?.weakest.persona.id === persona.id

                      return (
                        <div
                          key={pr.personaId}
                          className={`bg-bg-surface rounded-[24px] p-5 border transition-all ${
                            isHighest
                              ? 'border-green-500/40'
                              : isLowest
                              ? 'border-red-500/40'
                              : 'border-border-subtle'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-3">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
                              style={{ backgroundColor: isColored ? persona.colorHex : '#222' }}
                            >
                              {persona.emoji}
                            </span>
                            <span className="text-sm font-bold text-white truncate">{persona.name.split('/')[0].trim()}</span>
                          </div>
                          <div className="flex items-center justify-between mb-2">
                            <GradeBadge grade={pr.result.overallGrade} size="lg" />
                            <ScoreBadge score={pr.result.overallScore} max={25} />
                          </div>
                          {isHighest && (
                            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 mt-1">
                              Highest
                            </span>
                          )}
                          {isLowest && (
                            <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 mt-1">
                              Lowest
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ── 2. Dimension Heatmap ── */}
              {completedResults.length >= 2 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> RDCH+M Heatmap
                  </h3>
                  <div className="bg-bg-surface rounded-[24px] p-6 border border-border-subtle overflow-x-auto">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr>
                          <th className="text-left text-xs font-extrabold uppercase tracking-widest text-text-tertiary pb-4 pr-4 w-40">
                            Dimension
                          </th>
                          {personaResults.map(pr => {
                            const persona = personas.find(p => p.id === pr.personaId)!
                            return (
                              <th key={pr.personaId} className="text-center pb-4 px-2">
                                <div className="flex flex-col items-center gap-1">
                                  <span className="text-base">{persona.emoji}</span>
                                  <span className="text-xs font-bold text-text-secondary whitespace-nowrap">
                                    {persona.name.split('/')[0].trim().split(' ').slice(0, 2).join(' ')}
                                  </span>
                                </div>
                              </th>
                            )
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {DIMENSION_KEYS.map(key => (
                          <tr key={key}>
                            <td className="py-2 pr-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black bg-bg-surface-hover text-brand-primary"
                                >
                                  {DIMENSION_SHORT[key]}
                                </span>
                                <span className="text-sm font-bold text-text-primary">{DIMENSION_NAMES[key]}</span>
                              </div>
                            </td>
                            {personaResults.map(pr => (
                              <td key={pr.personaId} className="py-2 px-2">
                                {pr.result ? (
                                  <HeatmapCell score={pr.result.dimensions[key].score} />
                                ) : (
                                  <div className="h-12 rounded-xl bg-bg-surface-hover flex items-center justify-center text-text-tertiary text-xs">
                                    &mdash;
                                  </div>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                        {/* Total row */}
                        <tr className="border-t border-border-subtle">
                          <td className="pt-4 pr-4">
                            <span className="text-sm font-black text-white">Total</span>
                          </td>
                          {personaResults.map(pr => (
                            <td key={pr.personaId} className="pt-4 px-2 text-center">
                              {pr.result ? (
                                <ScoreBadge score={pr.result.overallScore} max={25} />
                              ) : (
                                <span className="text-text-tertiary text-xs">&mdash;</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── 3. Consensus & Friction Panel ── */}
              {allDone && consensus && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> Consensus &amp; Friction
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    {/* Where they agree */}
                    <div className="bg-bg-surface rounded-[24px] p-6 border border-border-subtle">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-green-500/15 flex items-center justify-center">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </div>
                        <h4 className="text-sm font-black text-white">Where They Agree</h4>
                      </div>
                      {consensus.agree.length > 0 ? (
                        <ul className="space-y-2">
                          {consensus.agree.map((item, i) => (
                            <li key={i} className="text-sm text-text-secondary flex items-start gap-2">
                              <span className="text-green-400 mt-0.5 shrink-0">+</span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-text-tertiary italic">No strong agreement across all personas on any dimension.</p>
                      )}
                    </div>

                    {/* Where they diverge */}
                    <div className="bg-bg-surface rounded-[24px] p-6 border border-border-subtle">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-yellow-500/15 flex items-center justify-center">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="2.5">
                            <path d="M12 9v4M12 17h.01" />
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                          </svg>
                        </div>
                        <h4 className="text-sm font-black text-white">Where They Diverge</h4>
                      </div>
                      {consensus.diverge.length > 0 ? (
                        <ul className="space-y-3">
                          {consensus.diverge.map((item, i) => (
                            <li key={i} className="text-sm text-text-secondary">
                              <span className="font-bold text-white">{item.dimension}</span>
                              <span className="text-text-tertiary"> (spread: {item.spread})</span>
                              <div className="text-xs mt-1 text-text-tertiary">
                                <span className="text-green-400">{item.high}</span> scored highest,{' '}
                                <span className="text-red-400">{item.low}</span> scored lowest
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-text-tertiary italic">Scores are fairly consistent across personas.</p>
                      )}
                    </div>

                    {/* Weakest link */}
                    <div className="bg-bg-surface rounded-[24px] p-6 border border-red-500/20">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="15" y1="9" x2="9" y2="15" />
                            <line x1="9" y1="9" x2="15" y2="15" />
                          </svg>
                        </div>
                        <h4 className="text-sm font-black text-white">Weakest Link</h4>
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-lg">
                          {consensus.weakest.persona.emoji}
                        </span>
                        <span className="text-sm font-bold text-white">{consensus.weakest.persona.name}</span>
                      </div>
                      <p className="text-sm text-text-secondary mb-2">
                        Scored <span className="font-bold text-red-400">{consensus.weakest.result.overallScore}/25</span> overall
                      </p>
                      <p className="text-sm text-text-secondary">
                        Biggest concern:{' '}
                        <span className="font-bold text-white">{consensus.worstDimName}</span>{' '}
                        ({consensus.weakest.result.dimensions[consensus.worstDim as DimensionKey].score}/5)
                      </p>
                      <p className="text-xs text-text-tertiary mt-3 leading-relaxed italic">
                        &ldquo;{consensus.weakest.result.dimensions[consensus.worstDim as DimensionKey].explanation}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── 4. Individual Persona Cards (Expandable) ── */}
              {completedResults.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> Individual Persona Results
                  </h3>
                  <div className="space-y-4">
                    {personaResults.map(pr => {
                      if (!pr.result) return null
                      const persona = personas.find(p => p.id === pr.personaId)!
                      const isColored = persona.colorHex !== '#121212'
                      const isExpanded = expandedPersona === pr.personaId

                      return (
                        <div
                          key={pr.personaId}
                          className="bg-bg-surface rounded-[24px] border border-border-subtle overflow-hidden transition-all"
                        >
                          {/* Collapsed header - always visible */}
                          <button
                            onClick={() => setExpandedPersona(isExpanded ? null : pr.personaId)}
                            className="w-full flex items-center gap-4 p-6 text-left hover:bg-bg-surface-hover transition-all"
                          >
                            <span
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                              style={{ backgroundColor: isColored ? persona.colorHex : '#222' }}
                            >
                              {persona.emoji}
                            </span>
                            <div className="grow min-w-0">
                              <h4 className="text-base font-black text-white">{persona.name}</h4>
                              <p className="text-xs text-text-secondary truncate">{persona.buyingGroupLabel}</p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <GradeBadge grade={pr.result.overallGrade} size="sm" />
                              <ScoreBadge score={pr.result.overallScore} max={25} />
                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                className={`text-text-tertiary transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                              >
                                <polyline points="6 9 12 15 18 9" />
                              </svg>
                            </div>
                          </button>

                          {/* Expanded content */}
                          {isExpanded && (
                            <div className="px-6 pb-6 space-y-6 border-t border-border-subtle pt-6">
                              {/* First reaction */}
                              <div className="bg-bg-surface-hover rounded-2xl p-5 border-l-2 border-brand-primary">
                                <p className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">First Reaction</p>
                                <p className="text-[15px] text-text-primary leading-relaxed italic">
                                  &ldquo;{pr.result.firstReaction}&rdquo;
                                </p>
                              </div>

                              {/* Dimensions */}
                              <div>
                                <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3">RDCH+M Breakdown</p>
                                <div className="grid grid-cols-3 gap-3">
                                  {DIMENSION_KEYS.map(key => (
                                    <div key={key} className="bg-bg-deep rounded-2xl p-4 border border-border-subtle">
                                      <div className="flex items-center justify-between mb-2">
                                        <h5 className="text-sm font-bold text-white">{DIMENSION_NAMES[key]}</h5>
                                        <ScoreBadge score={pr.result!.dimensions[key].score} max={5} />
                                      </div>
                                      <p className="text-xs text-text-secondary leading-relaxed">{pr.result!.dimensions[key].explanation}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Fixes */}
                              {pr.result.fixes.length > 0 && (
                                <div>
                                  <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3">Fix These First</p>
                                  <div className="space-y-3">
                                    {pr.result.fixes.map((fix, i) => (
                                      <div key={i} className="bg-bg-deep rounded-2xl p-4 border border-border-subtle">
                                        <div className="mb-2"><SeverityBadge severity={fix.severity} /></div>
                                        <p className="text-sm text-text-secondary mb-1">{fix.issue}</p>
                                        <p className="text-sm text-text-primary">
                                          <span className="text-brand-primary font-bold mr-1">*</span>
                                          {fix.fix}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Quick Fix Rewrite */}
                              <div>
                                <p className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3">Quick Fix Rewrite</p>
                                <div className="bg-bg-deep rounded-2xl p-5 border border-border-subtle">
                                  <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">{pr.result.rewrites.quickFix}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ── 5. Test Another Message ── */}
              {allDone && (
                <button
                  onClick={handleReset}
                  className="w-full bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all"
                >
                  + Test Another Message
                </button>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
