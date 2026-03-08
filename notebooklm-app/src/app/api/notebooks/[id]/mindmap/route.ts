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

    await connectDB()
    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    const docs = await Document.find({ _id: { $in: notebook.documents } }).lean()
    const notesText = docs.map((d: any) => `[${d.title}]\n${d.extractedText || ''}`).join('\n\n---\n\n').slice(0, 10000)

    const prompt = `Create a hierarchical mind map outline from these study notes.
Return ONLY a markdown outline with # for main topic, ## for subtopics, ### for details.
Keep it focused: max 6 subtopics, max 4 details each.
Detect the language of the notes and use the same language (Hindi/English/Hinglish).

Notes:
${notesText}

Return ONLY the markdown outline, no explanation:`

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
        completion = await kimi.chat.completions.create({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 1500 })
        break
      } catch (err: any) {
        if (err?.status === 429 || err?.status === 404) { console.warn(`Mindmap: ${model} unavailable`); continue }
        throw err
      }
    }
    if (!completion) throw new Error('All models unavailable')

    const markdown = completion.choices[0]?.message?.content?.trim() || ''

    return NextResponse.json({ markdown, notebookTitle: notebook.title })
  } catch (error) {
    console.error('Mindmap error:', error)
    return NextResponse.json({ error: 'Mind map generation failed' }, { status: 500 })
  }
}
