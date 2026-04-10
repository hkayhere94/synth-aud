'use client'

import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import { personas } from '@/lib/personas'
import { MISSION_LABELS, FUNNEL_LABELS, Mission, FunnelStage } from '@/lib/prompts/evaluate'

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

type Verdict = {
  winner: 'yours' | 'theirs' | 'tie'
  summary: string
  yourStrengths: string[]
  theirStrengths: string[]
  howToCloseGap: string
}

type VersusResult = {
  yours: EvalResult
  theirs: EvalResult
  verdict: Verdict | null
}

const DIMENSION_NAMES: Record<string, string> = {
  relevance: 'Relevance',
  differentiation: 'Differentiation',
  credibility: 'Credibility',
  human: 'Human',
  messagingHouse: 'Messaging House',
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

function GradeBadge({ grade, size = 'lg' }: { grade: string; size?: 'lg' | 'xl' }) {
  const colors: Record<string, string> = { A: '#22c55e', B: '#eab308', C: '#f97316', D: '#ef4444', F: '#ef4444' }
  const c = colors[grade] || '#737373'
  return (
    <span className={`${size === 'xl' ? 'text-5xl' : 'text-3xl'} font-black`} style={{ color: c }}>
      {grade}
    </span>
  )
}

function MiniScorecard({ result, label, accentColor }: { result: EvalResult; label: string; accentColor: string }) {
  return (
    <div className="bg-bg-surface rounded-[24px] border border-border-subtle p-6 flex-1" style={{ borderTopColor: accentColor, borderTopWidth: '3px' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-extrabold uppercase tracking-widest" style={{ color: accentColor }}>{label}</h3>
        <div className="flex items-center gap-3">
          <GradeBadge grade={result.overallGrade} />
          <ScoreBadge score={result.overallScore} max={25} />
        </div>
      </div>

      <p className="text-sm text-text-primary italic leading-relaxed mb-5">
        &ldquo;{result.firstReaction}&rdquo;
      </p>

      <div className="space-y-2">
        {result.dimensions && Object.entries(result.dimensions).map(([key, dim]) => (
          <div key={key} className="flex items-center justify-between py-1.5">
            <span className="text-xs font-bold text-text-secondary">{DIMENSION_NAMES[key] || key}</span>
            <ScoreBadge score={dim.score} max={5} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function VersusPage() {
  const [personaId, setPersonaId] = useState(personas[0].id)
  const [mission, setMission] = useState<Mission>('stand-out')
  const [funnelStage, setFunnelStage] = useState<FunnelStage>('mofu')
  const [yourContent, setYourContent] = useState('')
  const [theirContent, setTheirContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<VersusResult | null>(null)

  const selectedPersona = personas.find(p => p.id === personaId) || personas[0]

  const handleCompare = async () => {
    if (!yourContent.trim() || !theirContent.trim() || loading) return
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/versus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaId, mission, funnelStage, yourContent, theirContent }),
      })
      const data = await res.json()
      setResult(data)
    } catch {
      alert('Comparison failed. Check your API key.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        <div className="px-8 py-5 border-b border-border-subtle shrink-0">
          <h1 className="text-2xl font-black text-white">Head-to-Head: Your Messaging vs. Theirs</h1>
          <p className="text-sm text-text-secondary mt-1">Compare two pieces of content against the same buyer persona</p>
        </div>

        <div className="px-8 py-8 max-w-6xl w-full mx-auto">
          {/* Config */}
          {!result && (
            <>
              <div className="grid grid-cols-3 gap-6 mb-8">
                <div>
                  <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                    Persona
                  </label>
                  <select
                    value={personaId}
                    onChange={(e) => setPersonaId(e.target.value)}
                    className="w-full bg-bg-surface border border-border-subtle rounded-xl px-4 py-3 text-sm text-text-primary outline-none focus:border-brand-primary"
                  >
                    {personas.map(p => (
                      <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                    Mission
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
                <div>
                  <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                    Funnel Stage
                  </label>
                  <div className="flex gap-2">
                    {(Object.entries(FUNNEL_LABELS) as [FunnelStage, string][]).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => setFunnelStage(key)}
                        className={`flex-1 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                          funnelStage === key
                            ? 'bg-brand-primary text-black border-brand-primary'
                            : 'bg-bg-surface text-text-secondary border-border-subtle hover:border-text-tertiary'
                        }`}
                      >
                        {label.split(' — ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Two text areas side by side */}
              <div className="grid grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                    Your Content
                  </label>
                  <textarea
                    value={yourContent}
                    onChange={(e) => setYourContent(e.target.value)}
                    placeholder="Paste your messaging here..."
                    className="w-full bg-bg-surface border-2 border-green-500/30 rounded-xl px-5 py-4 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-green-500/60 resize-none min-h-[200px]"
                    rows={8}
                  />
                </div>
                <div>
                  <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                    Their Content
                  </label>
                  <textarea
                    value={theirContent}
                    onChange={(e) => setTheirContent(e.target.value)}
                    placeholder="Paste competitor messaging here..."
                    className="w-full bg-bg-surface border-2 border-red-500/30 rounded-xl px-5 py-4 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-red-500/60 resize-none min-h-[200px]"
                    rows={8}
                  />
                </div>
              </div>

              <button
                onClick={handleCompare}
                disabled={loading || !yourContent.trim() || !theirContent.trim()}
                className="w-full bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all disabled:opacity-40"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-3">
                    <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    Comparing... this takes a moment
                  </span>
                ) : (
                  `Compare as ${selectedPersona.name}`
                )}
              </button>
            </>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-8">
              {/* Side by side scorecards */}
              <div className="flex gap-6">
                <MiniScorecard result={result.yours} label="Your Content" accentColor="#22c55e" />
                <MiniScorecard result={result.theirs} label="Their Content" accentColor="#ef4444" />
              </div>

              {/* Verdict */}
              {result.verdict && (
                <div className="bg-bg-surface rounded-[24px] border border-brand-primary/30 p-8 space-y-6">
                  <div className="flex items-center gap-4">
                    <span className="text-brand-primary text-3xl font-black">*</span>
                    <div>
                      <h3 className="text-xl font-black text-white">The Verdict</h3>
                      <p className="text-sm text-text-secondary mt-1">{result.verdict.summary}</p>
                    </div>
                    <div className="ml-auto">
                      {result.verdict.winner === 'yours' && (
                        <span className="text-sm font-extrabold px-4 py-2 rounded-full bg-green-500/20 text-green-400">
                          Your Content Wins
                        </span>
                      )}
                      {result.verdict.winner === 'theirs' && (
                        <span className="text-sm font-extrabold px-4 py-2 rounded-full bg-red-500/20 text-red-400">
                          Their Content Wins
                        </span>
                      )}
                      {result.verdict.winner === 'tie' && (
                        <span className="text-sm font-extrabold px-4 py-2 rounded-full bg-yellow-500/20 text-yellow-400">
                          It&apos;s a Tie
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-widest text-green-400 mb-3">Where Yours Is Stronger</h4>
                      <div className="space-y-2">
                        {result.verdict.yourStrengths.map((s, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <span className="text-green-400 text-sm mt-0.5 shrink-0">+</span>
                            <p className="text-sm text-text-primary">{s}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold uppercase tracking-widest text-red-400 mb-3">Where Theirs Is Stronger</h4>
                      <div className="space-y-2">
                        {result.verdict.theirStrengths.map((s, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <span className="text-red-400 text-sm mt-0.5 shrink-0">+</span>
                            <p className="text-sm text-text-primary">{s}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-3">How to Close the Gap</h4>
                    <div className="bg-bg-surface-hover rounded-2xl p-5">
                      <p className="text-sm text-text-primary leading-relaxed">{result.verdict.howToCloseGap}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Reset */}
              <button
                onClick={() => { setResult(null); setYourContent(''); setTheirContent('') }}
                className="w-full bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all"
              >
                + Compare Again
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
