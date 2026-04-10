import { openai } from '@/lib/openai'
import { getPersonaById } from '@/lib/personas'
import { buildEvaluatePrompt, Mission, FunnelStage, MISSION_LABELS, FUNNEL_LABELS } from '@/lib/prompts/evaluate'
import { saveEvaluation } from '@/lib/storage'
import { randomUUID } from 'crypto'

export async function POST(req: Request) {
  const { personaId, mission, funnelStage, content, skipSave } = await req.json()

  const persona = getPersonaById(personaId)
  if (!persona) {
    return new Response('Persona not found', { status: 404 })
  }

  const prompt = buildEvaluatePrompt(
    persona,
    mission as Mission,
    funnelStage as FunnelStage,
    content
  )

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 3000,
    response_format: { type: 'json_object' },
  })

  const result = response.choices[0]?.message?.content
  if (!result) {
    return new Response('No response from model', { status: 500 })
  }

  try {
    const parsed = JSON.parse(result)

    // Auto-save to history unless explicitly skipped
    if (!skipSave) {
      try {
        saveEvaluation({
          id: randomUUID(),
          timestamp: new Date().toISOString(),
          personaId,
          personaName: persona.name,
          personaEmoji: persona.emoji,
          mission: MISSION_LABELS[mission as Mission] || mission,
          funnelStage: FUNNEL_LABELS[funnelStage as FunnelStage] || funnelStage,
          content: content.slice(0, 200),
          contentFull: content,
          overallScore: parsed.overallScore,
          overallGrade: parsed.overallGrade,
          result: parsed,
        })
      } catch {
        // Don't fail the request if saving fails
        console.error('Failed to save evaluation to history')
      }
    }

    return Response.json(parsed)
  } catch {
    return Response.json({ raw: result, error: 'Failed to parse JSON' }, { status: 500 })
  }
}
