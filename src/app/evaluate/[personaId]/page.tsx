'use client'

import { useParams } from 'next/navigation'
import { useState } from 'react'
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

type DebateVariant = {
  variantName: string
  score: number
  reaction: string
  quotedReaction: string
  works: string[]
  doesntWork: string[]
  bottomLine: string
}
type DebateSynthesis = {
  alignment: string
  disagreement: string
  blindSpot: string
  strategistsCall: string
}
type DebateResult = { variants: DebateVariant[]; synthesis: DebateSynthesis }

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

function GradeBadge({ grade }: { grade: string }) {
  const colors: Record<string, string> = { A: '#22c55e', B: '#eab308', C: '#f97316', D: '#ef4444', F: '#ef4444' }
  const c = colors[grade] || '#737373'
  return (
    <span className="text-5xl font-black" style={{ color: c }}>{grade}</span>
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

function ReactionBadge({ reaction }: { reaction: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    Boost: { bg: '#22c55e20', text: '#22c55e' },
    Agree: { bg: '#3b82f620', text: '#3b82f6' },
    Skeptical: { bg: '#eab30820', text: '#eab308' },
    Drop: { bg: '#ef444420', text: '#ef4444' },
  }
  const c = colors[reaction] || colors.Skeptical
  return (
    <span className="text-sm font-extrabold px-3 py-1 rounded-full" style={{ backgroundColor: c.bg, color: c.text }}>
      {reaction}
    </span>
  )
}

export default function EvaluatePage() {
  const params = useParams()
  const personaId = params.personaId as string
  const persona = personas.find(p => p.id === personaId)

  const [mission, setMission] = useState<Mission>('stand-out')
  const [funnelStage, setFunnelStage] = useState<FunnelStage>('mofu')
  const [content, setContent] = useState('')
  const [urlInput, setUrlInput] = useState('')
  const [urlLoading, setUrlLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<EvalResult | null>(null)
  const [debateResult, setDebateResult] = useState<DebateResult | null>(null)
  const [debateLoading, setDebateLoading] = useState(false)
  const [activeRewrite, setActiveRewrite] = useState<'quickFix' | 'standOut' | 'plainEnglish'>('quickFix')
  const [activeVariant, setActiveVariant] = useState(0)
  const [showDebateTab, setShowDebateTab] = useState(false)
  const [savingInsight, setSavingInsight] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCopyScorecard = () => {
    if (!result || !persona) return
    const dims = Object.entries(result.dimensions)
      .map(([k, d]) => `  ${DIMENSION_NAMES[k]}: ${d.score}/5 — ${d.explanation}`)
      .join('\n')
    const fixes = result.fixes
      .map(f => `  [${f.severity}] ${f.issue} → ${f.fix}`)
      .join('\n')
    const text = [
      `SCORECARD: ${persona.name} (${persona.buyingGroupLabel})`,
      `Grade: ${result.overallGrade} | Score: ${result.overallScore}/25`,
      ``,
      `First Reaction:`,
      `"${result.firstReaction}"`,
      ``,
      `RDCH+M Breakdown:`,
      dims,
      ``,
      `Fixes:`,
      fixes || '  None',
      ``,
      `How to Win:`,
      `  ${result.howToWin}`,
      ``,
      `Quick Fix Rewrite:`,
      `  ${result.rewrites.quickFix}`,
    ].join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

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

  const handleSaveInsight = async (type: 'reaction' | 'fix' | 'rewrite' | 'strategy', text: string) => {
    const key = `${type}-${text.slice(0, 20)}`
    setSavingInsight(key)
    try {
      await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personaId,
          personaName: persona?.name || '',
          type,
          text,
          source: content.slice(0, 100),
        }),
      })
    } catch {
      alert('Failed to save insight')
    } finally {
      setSavingInsight(null)
    }
  }

  if (!persona) {
    return <div className="flex h-screen items-center justify-center text-text-secondary">Persona not found</div>
  }

  const handleEvaluate = async () => {
    if (!content.trim() || loading) return
    setLoading(true)
    setResult(null)
    setDebateResult(null)

    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaId, mission, funnelStage, content }),
      })
      const data = await res.json()
      setResult(data)
    } catch {
      alert('Evaluation failed. Check your API key.')
    } finally {
      setLoading(false)
    }
  }

  const handleDebate = async () => {
    if (!content.trim() || debateLoading) return
    setDebateLoading(true)

    try {
      const res = await fetch('/api/debate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personaId, mission, funnelStage, content }),
      })
      const data = await res.json()
      setDebateResult(data)
    } catch {
      alert('Debate failed. Check your API key.')
    } finally {
      setDebateLoading(false)
    }
  }

  const isColored = persona.colorHex !== '#121212'

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-y-auto">
        {/* Header */}
        <div className="px-8 py-5 border-b border-border-subtle flex items-center gap-3 shrink-0">
          <Link href="/" className="text-text-tertiary hover:text-text-secondary text-sm no-underline">&larr; Back</Link>
          <div className="flex items-center gap-3 ml-4">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
              style={{ backgroundColor: isColored ? persona.colorHex : '#222' }}
            >
              {persona.emoji}
            </span>
            <div>
              <h2 className="text-lg font-black text-white">Evaluate for {persona.name}</h2>
              <p className="text-xs text-text-secondary">{persona.buyingGroupLabel}</p>
            </div>
          </div>
        </div>

        <div className="px-8 py-8 max-w-4xl w-full mx-auto">
          {/* Tip */}
          <div className="bg-bg-surface border border-border-subtle rounded-2xl px-5 py-4 mb-8 text-sm text-text-secondary">
            <span className="text-brand-primary font-bold mr-2">*</span>
            Webpages, emails, ad copy, slide decks — test anything. I&apos;ll spot the issues before they become full-blown problems and show you exactly how to fix them.
          </div>

          {/* Input form */}
          {!result && (
            <>
              <div className="mb-6">
                <label className="text-xs font-extrabold uppercase tracking-widest text-text-tertiary mb-3 block">
                  First things first — what&apos;s the mission?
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
                  Alright, drop your content —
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
                onClick={handleEvaluate}
                disabled={loading || !content.trim()}
                className="w-full bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all disabled:opacity-40"
              >
                {loading ? 'Evaluating...' : `Evaluate for ${persona.name}`}
              </button>
            </>
          )}

          {/* Scorecard */}
          {result && (
            <div className="space-y-8">
              {/* Overall + first reaction */}
              <div className="bg-bg-surface rounded-[24px] p-8 border border-border-subtle">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <span
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                      style={{ backgroundColor: isColored ? persona.colorHex : '#222' }}
                    >
                      {persona.emoji}
                    </span>
                    <div>
                      <h3 className="text-lg font-black text-white">{persona.name}</h3>
                      <p className="text-xs text-text-secondary">{persona.buyingGroupLabel}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <GradeBadge grade={result.overallGrade} />
                    <ScoreBadge score={result.overallScore} max={25} />
                  </div>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <p className="text-text-primary text-[15px] leading-relaxed italic">
                    &ldquo;{result.firstReaction}&rdquo;
                  </p>
                  <button
                    onClick={() => handleSaveInsight('reaction', result.firstReaction)}
                    disabled={savingInsight === `reaction-${result.firstReaction.slice(0, 20)}`}
                    className="shrink-0 text-xs font-bold text-text-tertiary hover:text-brand-primary transition-colors"
                    title="Save to insights"
                  >
                    {savingInsight === `reaction-${result.firstReaction.slice(0, 20)}` ? 'Saved!' : 'Save'}
                  </button>
                </div>
              </div>

              {/* RDCH+M Breakdown */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                  <span>+</span> RDCH+M Breakdown
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  {Object.entries(result.dimensions).map(([key, dim]) => (
                    <div key={key} className="bg-bg-surface rounded-2xl p-5 border border-border-subtle">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-white">{DIMENSION_NAMES[key]}</h4>
                        <ScoreBadge score={dim.score} max={5} />
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">{dim.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fix These First */}
              {result.fixes.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                    <span>+</span> Fix These First
                  </h3>
                  <div className="space-y-4">
                    {result.fixes.map((fix, i) => (
                      <div key={i} className="bg-bg-surface rounded-2xl p-5 border border-border-subtle">
                        <div className="flex items-center justify-between mb-2">
                          <SeverityBadge severity={fix.severity} />
                          <button
                            onClick={() => handleSaveInsight('fix', `[${fix.severity}] ${fix.issue} → ${fix.fix}`)}
                            className="text-xs font-bold text-text-tertiary hover:text-brand-primary transition-colors"
                          >
                            Save
                          </button>
                        </div>
                        <p className="text-sm text-text-secondary mb-2">{fix.issue}</p>
                        <p className="text-sm text-text-primary">
                          <span className="text-brand-primary font-bold mr-1">*</span>
                          {fix.fix}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* How to Win */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                  <span>+</span> How you win {persona.name} over
                </h3>
                <div className="bg-bg-surface rounded-2xl p-5 border border-border-subtle">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm text-text-primary leading-relaxed italic">{result.howToWin}</p>
                    <button
                      onClick={() => handleSaveInsight('strategy', result.howToWin)}
                      className="shrink-0 text-xs font-bold text-text-tertiary hover:text-brand-primary transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {/* Rewrite Options */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-4 flex items-center gap-2">
                  <span>+</span> Rewrite Options
                </h3>
                <div className="flex gap-3 mb-4">
                  {(['quickFix', 'standOut', 'plainEnglish'] as const).map((key) => {
                    const labels = { quickFix: 'Quick Fix', standOut: 'Stand Out', plainEnglish: 'Plain English' }
                    return (
                      <button
                        key={key}
                        onClick={() => setActiveRewrite(key)}
                        className={`px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
                          activeRewrite === key
                            ? 'bg-brand-primary text-black border-brand-primary'
                            : 'bg-bg-surface text-text-secondary border-border-subtle'
                        }`}
                      >
                        {labels[key]}
                      </button>
                    )
                  })}
                </div>
                <div className="bg-bg-surface rounded-2xl p-5 border border-border-subtle">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm text-text-primary leading-relaxed whitespace-pre-wrap">{result.rewrites[activeRewrite]}</p>
                    <button
                      onClick={() => handleSaveInsight('rewrite', result.rewrites[activeRewrite])}
                      className="shrink-0 text-xs font-bold text-text-tertiary hover:text-brand-primary transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {/* Debate launcher */}
              <div className="bg-bg-surface rounded-[24px] p-6 border border-brand-primary/30 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <span className="text-brand-primary">*</span>
                    The {persona.name.split('/')[0].trim()}verse
                  </h3>
                  <p className="text-sm text-text-secondary mt-1">
                    Three {persona.name} mindsets — {persona.variants.map(v => v.label).join(', ')}
                  </p>
                </div>
                <button
                  onClick={handleDebate}
                  disabled={debateLoading}
                  className="bg-brand-primary text-black font-extrabold px-6 py-3 rounded-xl hover:bg-brand-primary-dark transition-all disabled:opacity-40"
                >
                  {debateLoading ? 'Debating...' : 'Launch'}
                </button>
              </div>

              {/* Debate Results */}
              {debateResult && (
                <div className="bg-bg-surface rounded-[24px] p-6 border border-border-subtle space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-black text-white flex items-center gap-2">
                      <span className="text-brand-primary">*</span>
                      The {persona.name.split('/')[0].trim()}verse
                    </h3>
                  </div>

                  {/* Variant tabs */}
                  <div className="flex gap-3">
                    {debateResult.variants.map((v, i) => (
                      <button
                        key={i}
                        onClick={() => { setActiveVariant(i); setShowDebateTab(false) }}
                        className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                          !showDebateTab && activeVariant === i
                            ? 'bg-brand-primary text-black border-brand-primary'
                            : 'bg-bg-surface-hover text-text-secondary border-border-subtle'
                        }`}
                      >
                        {v.variantName}
                        <span className="ml-2 text-xs font-extrabold">{v.score}/25</span>
                      </button>
                    ))}
                    <button
                      onClick={() => setShowDebateTab(true)}
                      className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                        showDebateTab
                          ? 'bg-brand-primary text-black border-brand-primary'
                          : 'bg-bg-surface-hover text-text-secondary border-border-subtle'
                      }`}
                    >
                      Debate
                    </button>
                  </div>

                  {/* Variant detail */}
                  {!showDebateTab && debateResult.variants[activeVariant] && (() => {
                    const v = debateResult.variants[activeVariant]
                    return (
                      <div className="space-y-5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xl font-black text-white">{v.variantName}</h4>
                          <div className="flex items-center gap-3">
                            <ReactionBadge reaction={v.reaction} />
                            <ScoreBadge score={v.score} max={25} />
                          </div>
                        </div>
                        <div className="bg-bg-surface-hover rounded-2xl p-5 border-l-2 border-brand-primary">
                          <p className="text-sm text-text-primary italic leading-relaxed">&ldquo;{v.quotedReaction}&rdquo;</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h5 className="text-xs font-extrabold uppercase tracking-widest text-green-400 mb-3">+ Works</h5>
                            {v.works.map((w, i) => (
                              <p key={i} className="text-sm text-text-secondary mb-2">{w}</p>
                            ))}
                          </div>
                          <div>
                            <h5 className="text-xs font-extrabold uppercase tracking-widest text-red-400 mb-3">+ Doesn&apos;t</h5>
                            {v.doesntWork.map((d, i) => (
                              <p key={i} className="text-sm text-text-secondary mb-2">{d}</p>
                            ))}
                          </div>
                        </div>
                        <div className="bg-bg-surface-hover rounded-2xl p-5">
                          <h5 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">+ Bottom Line</h5>
                          <p className="text-sm text-text-primary font-bold">{v.bottomLine}</p>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Debate synthesis */}
                  {showDebateTab && debateResult.synthesis && (
                    <div className="space-y-5">
                      <div>
                        <h5 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">+ Where they align</h5>
                        <p className="text-sm text-text-primary leading-relaxed">{debateResult.synthesis.alignment}</p>
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">+ The Debate</h5>
                        <p className="text-sm text-text-primary leading-relaxed">{debateResult.synthesis.disagreement}</p>
                      </div>
                      <div>
                        <h5 className="text-xs font-extrabold uppercase tracking-widest text-red-400 mb-2">+ Blind Spot</h5>
                        <p className="text-sm text-text-primary leading-relaxed">{debateResult.synthesis.blindSpot}</p>
                      </div>
                      <div className="bg-bg-surface-hover rounded-2xl p-5">
                        <h5 className="text-xs font-extrabold uppercase tracking-widest text-brand-primary mb-2">+ Strategist&apos;s Call</h5>
                        <p className="text-sm text-text-primary font-bold leading-relaxed">{debateResult.synthesis.strategistsCall}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-4">
                <button
                  onClick={handleCopyScorecard}
                  className="flex-1 bg-bg-surface border border-border-subtle text-text-secondary font-extrabold text-base py-4 rounded-xl hover:border-brand-primary hover:text-brand-primary transition-all"
                >
                  {copied ? 'Copied to clipboard!' : 'Copy Scorecard'}
                </button>
                <button
                  onClick={() => { setResult(null); setDebateResult(null); setContent(''); setCopied(false) }}
                  className="flex-1 bg-brand-primary text-black font-extrabold text-base py-4 rounded-xl hover:bg-brand-primary-dark transition-all"
                >
                  + Test Another Message
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  )
}
