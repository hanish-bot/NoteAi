import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import Document from '@/models/Document'
import { getKimi } from '@/lib/kimi'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const { topic } = await req.json()

    await connectDB()
    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    const docs = await Document.find({ _id: { $in: notebook.documents } }).lean()
    const notesText = docs.map((d: any) => `[${d.title}]\n${d.extractedText || ''}`).join('\n\n---\n\n').slice(0, 8000)

    const prompt = `You are an expert infographic designer. Based on the following study notes, create a structured infographic layout.

Topic focus: ${topic || 'All topics in the notes'}

Notes:
${notesText}

Return ONLY valid JSON (no markdown, no explanation):
{
  "title": "Infographic Main Title",
  "subtitle": "Brief subtitle or tagline",
  "sections": [
    {
      "heading": "Section Heading",
      "icon": "📌",
      "color": "#6366F1",
      "points": ["Key fact 1", "Key fact 2", "Key fact 3"]
    }
  ],
  "keyStats": [
    { "value": "5", "label": "Key Points" }
  ],
  "footer": "Footer summary text — one sentence takeaway"
}

Rules:
- 4 to 6 sections
- Each section has 2-4 concise bullet points (max 60 chars each)
- 2 to 4 keyStats with short values (numbers, %, short words)
- Choose distinct colors per section from: #6366F1, #8B5CF6, #EC4899, #10B981, #F59E0B, #3B82F6
- Icons should be relevant emojis`

    const kimi = getKimi()
    const MODELS = [
      'arcee-ai/trinity-large-preview:free',
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-12b-it:free',
      'liquid/lfm-2.5-1.2b-instruct:free',
      'google/gemma-3-4b-it:free',
    ]
    let completion: any = null
    for (const model of MODELS) {
      try {
        completion = await kimi.chat.completions.create({
          model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
        })
        break
      } catch (err: any) {
        if (err?.status === 429 || err?.status === 404) { console.warn(`Infographic: model ${model} unavailable, trying next...`); continue }
        throw err
      }
    }
    if (!completion) throw new Error('All models unavailable')

    const raw = completion.choices[0]?.message?.content || ''
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return NextResponse.json({ error: 'Failed to generate infographic' }, { status: 500 })

    const infographicData = JSON.parse(jsonMatch[0])

    return NextResponse.json({
      ...infographicData,
      notebookTitle: notebook.name,
    })
  } catch (error) {
    console.error('Infographic generation error:', error)
    return NextResponse.json({ error: 'Infographic generation failed' }, { status: 500 })
  }
}
