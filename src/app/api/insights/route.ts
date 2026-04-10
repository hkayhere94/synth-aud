import { saveInsight, getInsights, deleteInsight } from '@/lib/storage'
import { randomUUID } from 'crypto'

export async function GET() {
  const insights = getInsights()
  return Response.json(insights)
}

export async function POST(req: Request) {
  const body = await req.json()
  const insight = saveInsight({
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    ...body,
  })
  return Response.json(insight)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) {
    return new Response('Missing id parameter', { status: 400 })
  }
  const deleted = deleteInsight(id)
  if (!deleted) {
    return new Response('Insight not found', { status: 404 })
  }
  return Response.json({ success: true })
}
