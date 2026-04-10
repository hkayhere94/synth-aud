export async function POST(req: Request) {
  try {
    const { url } = await req.json()

    if (!url || typeof url !== 'string') {
      return Response.json({ error: 'Missing or invalid URL' }, { status: 400 })
    }

    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return Response.json({ error: 'Invalid URL format' }, { status: 400 })
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return Response.json({ error: 'Only HTTP and HTTPS URLs are supported' }, { status: 400 })
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    let response: Response
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AskTheBuyer/1.0)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      })
    } catch (err: unknown) {
      clearTimeout(timeout)
      const message = err instanceof Error && err.name === 'AbortError'
        ? 'Request timed out (10s)'
        : 'Failed to fetch URL'
      return Response.json({ error: message }, { status: 502 })
    }

    clearTimeout(timeout)

    if (!response.ok) {
      return Response.json({ error: `HTTP ${response.status}: ${response.statusText}` }, { status: 502 })
    }

    const html = await response.text()

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : ''

    // Strip script and style tags and their contents
    let text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
      // Strip remaining HTML tags
      .replace(/<[^>]+>/g, ' ')
      // Decode common HTML entities
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      // Collapse whitespace
      .replace(/\s+/g, ' ')
      .trim()

    // Limit to a reasonable length
    if (text.length > 10000) {
      text = text.slice(0, 10000) + '...'
    }

    return Response.json({ text, title })
  } catch {
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 })
  }
}
