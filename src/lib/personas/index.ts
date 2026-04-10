export type BuyingGroup = 'provider-rcm' | 'payer-ops'

export type MindsetVariant = {
  id: string
  name: string
  label: string
  description: string
  modifier: string // injected into system prompt to shift persona behavior
}

export type FunnelStage = 'tofu' | 'mofu' | 'bofu'

export type Persona = {
  id: string
  name: string
  title: string
  buyingGroup: BuyingGroup
  buyingGroupLabel: string
  emoji: string
  color: string // tailwind class or hex for card bg
  colorHex: string
  accentBg: string
  accentText: string
  description: string
  roleInDeal: string
  represents: string[]
  goals: string[]
  pains: string[]
  decisionCriteria: string[]
  redFlags: string[]
  sampleQuestions: string[]
  communicationStyle: string
  emotionalTriggers: string
  switchingPsychology: string
  changeManagementFear: string
  variants: MindsetVariant[]
  funnelBehavior: Record<FunnelStage, string>
  concerns: string[] // displayed on card
}

export { providerCfo } from './provider-cfo'
export { revCycleDirector } from './rev-cycle-director'
export { codingHimLead } from './coding-him-lead'
export { payerOps } from './payer-ops'

import { providerCfo } from './provider-cfo'
import { revCycleDirector } from './rev-cycle-director'
import { codingHimLead } from './coding-him-lead'
import { payerOps } from './payer-ops'

export const personas: Persona[] = [providerCfo, revCycleDirector, codingHimLead, payerOps]

export function getPersonaById(id: string): Persona | undefined {
  return personas.find(p => p.id === id)
}
