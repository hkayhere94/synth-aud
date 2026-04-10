'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
  {
    label: 'New Session',
    href: '/',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-[18px] h-[18px]">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    label: 'History',
    href: '/history',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-[18px] h-[18px]">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
  {
    label: 'Saved Insights',
    href: '/insights',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-[18px] h-[18px]">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-[260px] bg-bg-deep flex flex-col p-7 shrink-0 z-10">
      <Link href="/" className="flex items-center gap-3 mb-12 no-underline">
        <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center text-black">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </svg>
        </div>
        <span className="text-2xl font-black text-text-primary tracking-tight">AskTheBuyer</span>
      </Link>

      <nav className="flex flex-col gap-2 grow">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] font-bold transition-all no-underline ${
                isActive
                  ? 'bg-brand-primary text-black'
                  : 'text-text-secondary hover:bg-bg-surface hover:text-text-primary'
              }`}
            >
              {item.icon}
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="bg-bg-surface rounded-[20px] p-5 mt-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[13px] font-extrabold text-bg-deep" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            MK
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-extrabold text-text-primary">Marketing Team</span>
            <span className="text-xs text-text-secondary font-medium">Enterprise Workspace</span>
          </div>
        </div>
        <div className="h-1.5 bg-border-subtle rounded-full w-full overflow-hidden">
          <div className="h-full w-[45%] bg-brand-primary rounded-full" />
        </div>
      </div>
    </aside>
  )
}
