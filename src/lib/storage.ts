import fs from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), '.data')

export type StoredEvaluation = {
  id: string
  timestamp: string
  personaId: string
  personaName: string
  personaEmoji: string
  mission: string
  funnelStage: string
  content: string
  contentFull: string
  overallScore: number
  overallGrade: string
  result: Record<string, unknown>
}

export type StoredInsight = {
  id: string
  timestamp: string
  personaId: string
  personaName: string
  type: 'reaction' | 'fix' | 'rewrite' | 'strategy'
  text: string
  source: string
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function readJsonFile<T>(filename: string): T[] {
  ensureDataDir()
  const filePath = path.join(DATA_DIR, filename)
  if (!fs.existsSync(filePath)) {
    return []
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(raw) as T[]
  } catch {
    return []
  }
}

function writeJsonFile<T>(filename: string, data: T[]) {
  ensureDataDir()
  const filePath = path.join(DATA_DIR, filename)
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')
}

// Evaluations
export function saveEvaluation(evaluation: StoredEvaluation): StoredEvaluation {
  const evals = readJsonFile<StoredEvaluation>('evaluations.json')
  evals.unshift(evaluation)
  writeJsonFile('evaluations.json', evals)
  return evaluation
}

export function getEvaluations(): StoredEvaluation[] {
  return readJsonFile<StoredEvaluation>('evaluations.json')
}

export function deleteEvaluation(id: string): boolean {
  const evals = readJsonFile<StoredEvaluation>('evaluations.json')
  const filtered = evals.filter(e => e.id !== id)
  if (filtered.length === evals.length) return false
  writeJsonFile('evaluations.json', filtered)
  return true
}

// Insights
export function saveInsight(insight: StoredInsight): StoredInsight {
  const insights = readJsonFile<StoredInsight>('insights.json')
  insights.unshift(insight)
  writeJsonFile('insights.json', insights)
  return insight
}

export function getInsights(): StoredInsight[] {
  return readJsonFile<StoredInsight>('insights.json')
}

export function deleteInsight(id: string): boolean {
  const insights = readJsonFile<StoredInsight>('insights.json')
  const filtered = insights.filter(i => i.id !== id)
  if (filtered.length === insights.length) return false
  writeJsonFile('insights.json', filtered)
  return true
}
