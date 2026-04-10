'use client'

import { useParams } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import { personas } from '@/lib/personas'
import Link from 'next/link'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

export default function ChatPage() {
  const params = useParams()
  const personaId = params.personaId as string
  const persona = personas.find(p => p.id === personaId)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (!persona) {
    return <div className="flex h-screen items-center justify-center text-text-secondary">Persona not found</div>
  }

  const handleSubmit = async (text?: string) => {
    const messageText = text || input.trim()
    if (!messageText || isStreaming) return

    const userMessage: Message = { role: 'user', content: messageText }
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInput('')
    setIsStreaming(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, personaId }),
      })

      if (!response.ok) throw new Error('Failed to get response')

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No reader')

      const decoder = new TextDecoder()
      let assistantContent = ''

      setMessages([...newMessages, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        assistantContent += decoder.decode(value, { stream: true })
        setMessages([...newMessages, { role: 'assistant', content: assistantContent }])
      }
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }])
    } finally {
      setIsStreaming(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const isColored = persona.colorHex !== '#121212'

  return (
    <>
      <Sidebar />
      <main className="grow flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <div className="px-8 py-5 border-b border-border-subtle flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-text-tertiary hover:text-text-secondary text-sm no-underline">&larr; Back</Link>
            <div className="flex items-center gap-3 ml-4">
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-extrabold"
                style={{ backgroundColor: isColored ? persona.colorHex : '#222', color: '#fff' }}
              >
                {persona.emoji}
              </span>
              <div>
                <h2 className="text-lg font-black text-white">{persona.name}</h2>
                <p className="text-xs text-text-secondary">{persona.buyingGroupLabel}</p>
              </div>
            </div>
          </div>
          <button
            className="text-sm text-brand-primary font-bold hover:underline"
            onClick={() => setMessages([])}
          >
            New conversation
          </button>
        </div>

        {/* Messages */}
        <div className="grow overflow-y-auto px-8 py-6">
          {messages.length === 0 && (
            <div className="max-w-2xl mx-auto mt-12">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-black text-brand-primary mb-1">{persona.name}</h2>
                <p className="text-sm text-text-secondary">{persona.buyingGroupLabel}</p>
                <p className="text-xs text-text-tertiary mt-2">{persona.represents.join(', ')}</p>
              </div>
              <p className="text-text-tertiary text-xs uppercase tracking-widest font-extrabold text-center mb-4">Try asking</p>
              <div className="flex flex-col gap-3">
                {persona.sampleQuestions.map((q, i) => (
                  <button
                    key={i}
                    className="text-left px-5 py-4 rounded-2xl border border-border-subtle text-text-secondary text-sm hover:border-brand-primary hover:text-text-primary transition-all"
                    onClick={() => handleSubmit(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="max-w-3xl mx-auto">
            {messages.map((msg, i) => (
              <div key={i} className={`mb-6 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 mt-1 mr-3"
                    style={{ backgroundColor: isColored ? persona.colorHex : '#222', color: '#fff' }}
                  >
                    {persona.emoji}
                  </span>
                )}
                <div
                  className={`max-w-[80%] px-5 py-4 rounded-2xl text-[15px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-bg-surface-hover text-text-primary rounded-br-md'
                      : 'bg-bg-surface text-text-primary rounded-bl-md'
                  }`}
                >
                  {msg.content || (
                    <span className="flex items-center gap-1 text-text-tertiary">
                      <span className="w-2 h-2 bg-brand-primary rounded-full animate-pulse" />
                      <span className="w-2 h-2 bg-brand-primary rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                      <span className="w-2 h-2 bg-brand-primary rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className="px-8 py-5 border-t border-border-subtle shrink-0">
          <div className="max-w-3xl mx-auto relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask ${persona.name} anything... (Enter to send)`}
              className="w-full bg-bg-surface rounded-2xl px-5 py-4 pr-14 text-[15px] text-text-primary placeholder:text-text-tertiary resize-none outline-none border border-border-subtle focus:border-brand-primary transition-colors"
              rows={1}
              disabled={isStreaming}
            />
            <button
              onClick={() => handleSubmit()}
              disabled={isStreaming || !input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-brand-primary rounded-lg flex items-center justify-center text-black disabled:opacity-30 transition-opacity"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      </main>
    </>
  )
}
