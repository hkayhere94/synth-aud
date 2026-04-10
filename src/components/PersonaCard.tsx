'use client'

import { Persona } from '@/lib/personas'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

type PersonaCardProps = {
  persona: Persona
}

export default function PersonaCard({ persona }: PersonaCardProps) {
  const router = useRouter()
  const [showModeSelector, setShowModeSelector] = useState(false)

  const isColored = persona.colorHex !== '#121212'
  const cardStyle = isColored
    ? { backgroundColor: persona.colorHex }
    : { backgroundColor: '#121212' }

  return (
    <>
      <div
        className="rounded-[32px] p-9 flex flex-col gap-5 transition-all cursor-pointer hover:-translate-y-1"
        style={cardStyle}
        onClick={() => setShowModeSelector(true)}
      >
        <div className="flex justify-between items-start">
          <span
            className="text-[11px] uppercase tracking-wider font-extrabold px-3 py-1.5 rounded-full"
            style={{
              backgroundColor: isColored ? '#ffffff' : '#222222',
              color: isColored ? persona.colorHex : '#ffffff',
            }}
          >
            {persona.buyingGroupLabel}
          </span>
          <div className="text-[32px]">{persona.emoji}</div>
        </div>

        <div>
          <h3 className="text-[26px] font-black text-white mb-2 tracking-tight">{persona.name}</h3>
          <p className={`text-[15px] leading-relaxed font-medium grow ${isColored ? 'text-white/85' : 'text-text-secondary'}`}>
            {persona.description}
          </p>
        </div>

        <div className={`border-t pt-6 mt-3 ${isColored ? 'border-white/15' : 'border-border-subtle'}`}>
          <div className={`text-[11px] mb-3 font-extrabold uppercase tracking-wider ${isColored ? 'text-white/60' : 'text-text-tertiary'}`}>
            Key Concerns
          </div>
          <div className="flex flex-wrap gap-2">
            {persona.concerns.map((concern) => (
              <span
                key={concern}
                className="text-xs font-semibold px-4 py-2 rounded-full text-white"
                style={{ backgroundColor: isColored ? 'rgba(255,255,255,0.15)' : '#222222' }}
              >
                {concern}
              </span>
            ))}
          </div>
        </div>
      </div>

      {showModeSelector && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center" onClick={() => setShowModeSelector(false)}>
          <div className="bg-bg-surface rounded-[32px] p-10 max-w-lg w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{persona.emoji}</span>
              <div>
                <h2 className="text-xl font-black text-white">{persona.name}</h2>
                <p className="text-sm text-text-secondary">{persona.buyingGroupLabel}</p>
              </div>
            </div>
            <p className="text-text-tertiary text-sm mb-8 mt-4 uppercase tracking-widest font-extrabold">What do you want to do?</p>

            <div className="grid grid-cols-2 gap-4">
              <button
                className="bg-bg-surface-hover border border-border-subtle rounded-2xl p-6 text-left hover:border-brand-primary transition-all group"
                onClick={() => router.push(`/evaluate/${persona.id}`)}
              >
                <span className="text-brand-primary text-lg font-bold">+</span>
                <h3 className="text-white font-bold mt-2 mb-1">Evaluate a message</h3>
                <p className="text-text-secondary text-sm">Test messaging against the RDCH+M framework</p>
              </button>

              <button
                className="bg-bg-surface-hover border border-border-subtle rounded-2xl p-6 text-left hover:border-brand-primary transition-all group"
                onClick={() => router.push(`/chat/${persona.id}`)}
              >
                <span className="text-brand-primary text-lg font-bold">+</span>
                <h3 className="text-white font-bold mt-2 mb-1">Ask an open question</h3>
                <p className="text-text-secondary text-sm">A live conversation — ask what they care about, what triggers them</p>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
