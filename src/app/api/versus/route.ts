import { openai } from '@/lib/openai'
import { getPersonaById } from '@/lib/personas'
import { buildEvaluatePrompt, Mission, FunnelStage } from '@/lib/prompts/evaluate'

export async function POST(req: Request) {
  const { personaId, mission, funnelStage, yourContent, theirContent } = await req.json()

  const persona = getPersonaById(personaId)
  if (!persona) {
    return new Response('Persona not found', { status: 404 })
  }

  const yourPrompt = buildEvaluatePrompt(persona, mission as Mission, funnelStage as FunnelStage, yourContent)
  const theirPrompt = buildEvaluatePrompt(persona, mission as Mission, funnelStage as FunnelStage, theirContent)

  // Run both evaluations in parallel
  const [yourResponse, theirResponse] = await Promise.all([
    openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: yourPrompt }],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
    }),
    openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: theirPrompt }],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
    }),
  ])

  const yourResult = yourResponse.choices[0]?.message?.content
  const theirResult = theirResponse.choices[0]?.message?.content

  if (!yourResult || !theirResult) {
    return new Response('No response from model', { status: 500 })
  }

  let yourParsed, theirParsed
  try {
    yourParsed = JSON.parse(yourResult)
    theirParsed = JSON.parse(theirResult)
  } catch {
    return Response.json({ error: 'Failed to parse evaluation results' }, { status: 500 })
  }

  // Now generate verdict
  const verdictPrompt = `You are a senior marketing strategist comparing two pieces of content evaluated by the ${persona.name}.

YOUR CONTENT evaluation:
${JSON.stringify(yourParsed, null, 2)}

THEIR CONTENT evaluation:
${JSON.stringify(theirParsed, null, 2)}

Compare these two evaluations and provide a verdict. Respond in this exact JSON format (no markdown, no code fences):

{
  "winner": "<yours|theirs|tie>",
  "summary": "<1-2 sentence verdict — who wins and why>",
  "yourStrengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "theirStrengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "howToCloseGap": "<1 paragraph: specific, actionable advice on how the losing content (or both if tie) can improve to beat the other>"
}`

  const verdictResponse = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: verdictPrompt }],
    temperature: 0.7,
    max_tokens: 1500,
    response_format: { type: 'json_object' },
  })

  const verdictResult = verdictResponse.choices[0]?.message?.content
  if (!verdictResult) {
    return Response.json({ yours: yourParsed, theirs: theirParsed, verdict: null })
  }

  try {
    const verdictParsed = JSON.parse(verdictResult)
    return Response.json({ yours: yourParsed, theirs: theirParsed, verdict: verdictParsed })
  } catch {
    return Response.json({ yours: yourParsed, theirs: theirParsed, verdict: null })
  }
}
