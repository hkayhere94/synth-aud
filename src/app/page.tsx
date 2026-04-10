import Sidebar from '@/components/Sidebar'
import PersonaCard from '@/components/PersonaCard'
import { personas } from '@/lib/personas'
import Link from 'next/link'

export default function Home() {
  return (
    <>
      <Sidebar />
      <main className="grow px-16 py-14 overflow-y-auto flex flex-col gap-12">
        <header className="max-w-[1000px]">
          <h1 className="text-[52px] font-black tracking-tight leading-[1.1]">
            Configure your messaging test.<br />
            <span className="text-white font-black">Who would you like to</span>
            <span className="text-brand-primary font-black ml-3">ask</span>?
          </h1>
        </header>

        <div className="bg-brand-primary rounded-[32px] px-10 py-10 flex items-center justify-between max-w-[1000px]">
          <div className="flex flex-col gap-2">
            <h2 className="text-[28px] font-black text-black tracking-tight">Test All Buying Groups</h2>
            <p className="text-[15px] text-black/70 font-semibold">
              Run your messaging against all 4 key personas simultaneously to spot consensus or friction.
            </p>
          </div>
          <Link
            href="/evaluate/all"
            className="bg-black text-white rounded-full px-8 py-4 text-[15px] font-extrabold flex items-center gap-2.5 hover:bg-[#222] transition-all hover:scale-[1.02] no-underline shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Run Multi-Test
          </Link>
        </div>

        <div className="bg-bg-surface rounded-[32px] px-10 py-10 flex items-center justify-between max-w-[1000px] border border-border-subtle">
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-bg-surface-hover flex items-center justify-center text-2xl font-black text-brand-primary border border-border-subtle">
              vs
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-[22px] font-black text-white tracking-tight">Head-to-Head Comparison</h2>
              <p className="text-[14px] text-text-secondary font-medium">
                Test your messaging against a competitor&apos;s — same buyer, side by side
              </p>
            </div>
          </div>
          <Link
            href="/evaluate/versus"
            className="bg-brand-primary text-black rounded-full px-8 py-4 text-[15px] font-extrabold flex items-center gap-2.5 hover:bg-brand-primary-dark transition-all hover:scale-[1.02] no-underline shrink-0"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
            </svg>
            Compare
          </Link>
        </div>

        <h3 className="text-[13px] font-extrabold text-text-secondary uppercase tracking-[2px] flex items-center gap-2.5 -mb-4">
          <span className="text-text-secondary text-xl font-semibold">+</span>
          Select Individual Persona
        </h3>

        <div className="grid grid-cols-2 gap-6 max-w-[1000px]">
          {personas.map((persona) => (
            <PersonaCard key={persona.id} persona={persona} />
          ))}
        </div>
      </main>
    </>
  )
}
