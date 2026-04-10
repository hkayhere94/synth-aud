import { openai } from '@/lib/openai'
import { getPersonaById } from '@/lib/personas'
import { buildChatSystemPrompt } from '@/lib/prompts/chat'

export async function POST(req: Request) {
  const { messages, personaId } = await req.json()

  const persona = getPersonaById(personaId)
  if (!persona) {
    return new Response('Persona not found', { status: 404 })
  }

  const systemPrompt = buildChatSystemPrompt(persona)

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
    stream: true,
    temperature: 0.8,
    max_tokens: 1500,
  })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      for await (const chunk of response) {
        const text = chunk.choices[0]?.delta?.content || ''
        if (text) {
          controller.enqueue(encoder.encode(text))
        }
      }
      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  })
}
