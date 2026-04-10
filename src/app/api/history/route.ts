import { saveEvaluation, getEvaluations, deleteEvaluation } from '@/lib/storage'

export async function GET() {
  const evaluations = getEvaluations()
  return Response.json(evaluations)
}

export async function POST(req: Request) {
  const body = await req.json()
  const evaluation = saveEvaluation(body)
  return Response.json(evaluation)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) {
    return new Response('Missing id parameter', { status: 400 })
  }
  const deleted = deleteEvaluation(id)
  if (!deleted) {
    return new Response('Evaluation not found', { status: 404 })
  }
  return Response.json({ success: true })
}
