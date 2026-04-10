import { openai } from '@/lib/openai'
import { getPersonaById } from '@/lib/personas'
import { buildDebatePrompt, buildDebateSynthesisPrompt, Mission, FunnelStage } from '@/lib/prompts/evaluate'

export async function POST(req: Request) {
  const { personaId, mission, funnelStage, content } = await req.json()

  const persona = getPersonaById(personaId)
  if (!persona) {
    return new Response('Persona not found', { status: 404 })
  }

  // Run all 3 variants in parallel
  const variantPromises = persona.variants.map(async (variant) => {
    const prompt = buildDebatePrompt(
      persona,
      variant.id,
      mission as Mission,
      funnelStage as FunnelStage,
      content
    )

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1500,
      response_format: { type: 'json_object' },
    })

    return response.choices[0]?.message?.content || '{}'
  })

  const variantResults = await Promise.all(variantPromises)

  // Generate synthesis
  const synthesisPrompt = buildDebateSynthesisPrompt(persona, variantResults)
  const synthesisResponse = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: synthesisPrompt }],
    temperature: 0.7,
    max_tokens: 1000,
    response_format: { type: 'json_object' },
  })

  const synthesisResult = synthesisResponse.choices[0]?.message?.content || '{}'

  try {
    const variants = variantResults.map(r => JSON.parse(r))
    const synthesis = JSON.parse(synthesisResult)
    return Response.json({ variants, synthesis })
  } catch {
    return Response.json({ raw: { variantResults, synthesisResult }, error: 'Failed to parse JSON' }, { status: 500 })
  }
}
