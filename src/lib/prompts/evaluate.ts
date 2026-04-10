import { Persona, FunnelStage } from '@/lib/personas'

export type { FunnelStage }

export type Mission = 'brand-love' | 'educate' | 'stand-out' | 'drive-action' | 'other'

export const MISSION_LABELS: Record<Mission, string> = {
  'brand-love': 'Build brand love',
  'educate': 'Educate the buyer',
  'stand-out': 'Stand out from competition',
  'drive-action': 'Drive action / conversion',
  'other': 'Something else',
}

export const FUNNEL_LABELS: Record<FunnelStage, string> = {
  tofu: 'TOFU — Awareness',
  mofu: 'MOFU — Consideration',
  bofu: 'BOFU — Decision',
}

const FUNNEL_WEIGHTS: Record<FunnelStage, Record<string, number>> = {
  tofu: { relevance: 1.3, differentiation: 0.9, credibility: 0.8, human: 1.3, messagingHouse: 0.7 },
  mofu: { relevance: 1.0, differentiation: 1.3, credibility: 1.2, human: 0.9, messagingHouse: 0.6 },
  bofu: { relevance: 0.8, differentiation: 0.9, credibility: 1.3, human: 0.7, messagingHouse: 1.3 },
}

export function getFunnelWeights(stage: FunnelStage) {
  return FUNNEL_WEIGHTS[stage]
}

export function buildEvaluatePrompt(
  persona: Persona,
  mission: Mission,
  funnelStage: FunnelStage,
  content: string
): string {
  return `You are a synthetic buyer persona evaluating marketing/sales content for Vee Healthtek. You represent the ${persona.name} — ${persona.roleInDeal}

YOUR ROLE AND PSYCHOLOGY:
${persona.communicationStyle}

YOUR GOALS: ${persona.goals.join('; ')}
YOUR PAINS: ${persona.pains.join('; ')}
YOUR RED FLAGS: ${persona.redFlags.join('; ')}

COMPETITIVE CONTEXT:
You're aware of R1 RCM ($2.6B, AI-first), Omega Healthcare (35K employees, broadest BPM), Optum ($19B, mega-vendor), GeBBS (coding specialist, KLAS top), AGS Health (hybrid AI+humans), and Ensemble (#1 KLAS managed services, born in a health system). Vee Healthtek is a mid-sized specialist (~5K employees, ~$100M rev, PE-backed, "7 of top 10 health systems").

VEE'S POSITIONING: "Maximizing healthcare financial outcomes with precision, innovation, and trusted expertise." Key proof points: 99%+ coding accuracy, $33M backlog clearance, tech+services hybrid, TA Associates PE backing, CEO from Optum/Accenture.

FUNNEL STAGE: ${funnelStage.toUpperCase()} — ${persona.funnelBehavior[funnelStage]}

MISSION: The goal of this content is to "${MISSION_LABELS[mission]}".

CONTENT TO EVALUATE:
---
${content}
---

EVALUATE this content using the RDCH+M framework. You MUST respond in this exact JSON format (no markdown, no code fences, just raw JSON):

{
  "overallScore": <number 1-25>,
  "overallGrade": "<A/B/C/D/F>",
  "firstReaction": "<1-2 sentence gut reaction as this buyer — in first person, opinionated>",
  "dimensions": {
    "relevance": {
      "score": <number 1-5>,
      "explanation": "<2-3 sentences: Does this speak to MY specific problems? Is it relevant to what I deal with daily?>"
    },
    "differentiation": {
      "score": <number 1-5>,
      "explanation": "<2-3 sentences: Does this stand out from R1, Optum, Omega, GeBBS, AGS, Ensemble? What makes Vee different here?>"
    },
    "credibility": {
      "score": <number 1-5>,
      "explanation": "<2-3 sentences: Do I believe these claims? Where's the proof? Are there specific numbers, case studies, third-party validation?>"
    },
    "human": {
      "score": <number 1-5>,
      "explanation": "<2-3 sentences: Does this feel like it was written for a real person, or for a committee? Does it acknowledge my reality?>"
    },
    "messagingHouse": {
      "score": <number 1-5>,
      "explanation": "<2-3 sentences: Does this align with Vee's core positioning? Is it consistent with what their sales team would say?>"
    }
  },
  "fixes": [
    {
      "severity": "<critical|moderate|low>",
      "issue": "<what's wrong>",
      "fix": "<specific actionable fix>"
    }
  ],
  "howToWin": "<1 paragraph: strategic insight on how this content could win you over — what would make you forward this internally or take a meeting>",
  "rewrites": {
    "quickFix": "<rewritten version with minimal changes — fix the biggest issues>",
    "standOut": "<bolder, more differentiated rewrite that makes Vee stand apart from competitors>",
    "plainEnglish": "<stripped down, jargon-free version that says what it means simply and directly>"
  }
}`
}

export function buildDebatePrompt(
  persona: Persona,
  variantId: string,
  mission: Mission,
  funnelStage: FunnelStage,
  content: string
): string {
  const variant = persona.variants.find(v => v.id === variantId)
  if (!variant) throw new Error(`Variant ${variantId} not found`)

  return `You are the "${variant.name}" variant of the ${persona.name} evaluating marketing content.

${variant.modifier}

YOUR CORE CONCERNS: ${persona.goals.join('; ')}
YOUR RED FLAGS: ${persona.redFlags.join('; ')}

FUNNEL STAGE: ${funnelStage.toUpperCase()} — ${persona.funnelBehavior[funnelStage]}
MISSION: "${MISSION_LABELS[mission]}"

CONTENT TO EVALUATE:
---
${content}
---

Respond in this exact JSON format (no markdown, no code fences):

{
  "variantName": "${variant.name}",
  "score": <number 1-25>,
  "reaction": "<Boost|Agree|Skeptical|Drop>",
  "quotedReaction": "<2-3 sentence first-person reaction in italics-worthy language — opinionated, specific>",
  "works": ["<bullet 1>", "<bullet 2>", "<bullet 3>"],
  "doesntWork": ["<bullet 1>", "<bullet 2>", "<bullet 3>"],
  "bottomLine": "<1-2 sentence recommendation — what should the reader do next?>"
}`
}

export function buildDebateSynthesisPrompt(
  persona: Persona,
  variantResults: string[]
): string {
  return `You are a senior marketing strategist analyzing how three mindset variants of the ${persona.name} reacted to the same content.

Here are the three variant evaluations:
${variantResults.map((r, i) => `VARIANT ${i + 1}:\n${r}`).join('\n\n')}

Synthesize these three perspectives. Respond in this exact JSON format (no markdown, no code fences):

{
  "alignment": "<Where do all three variants agree? What resonates universally?>",
  "disagreement": "<Where do they diverge? What creates tension between the variants?>",
  "blindSpot": "<What did NONE of them address? What's missing from the conversation?>",
  "strategistsCall": "<Your recommendation as a strategist: what should the marketing team do with this content based on these three reactions?>"
}`
}
