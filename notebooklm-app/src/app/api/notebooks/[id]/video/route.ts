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
    const { topic, slideCount = 6 } = await req.json()

    await connectDB()
    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    // Fetch all document text
    const docs = await Document.find({ _id: { $in: notebook.documents } }).lean()
    const notesText = docs.map((d: any) => `[${d.title}]\n${d.extractedText || ''}`).join('\n\n---\n\n').slice(0, 10000)

    const prompt = `You are an educational video script writer. Based on the following study notes, create an animated explainer video script.
Topic focus: ${topic || 'All topics in the notes'}
Number of slides: ${slideCount}

Notes:
${notesText}

Return ONLY valid JSON (no markdown, no explanation):
{
  "title": "Video Title",
  "slides": [
    {
      "title": "Slide Title",
      "bullets": ["Key point 1", "Key point 2", "Key point 3"],
      "narration": "Spoken narration text for this slide — detailed, friendly, educational (2-4 sentences)"
    }
  ]
}`

    const kimi = getKimi()
    const completion = await kimi.chat.completions.create({
      model: 'arcee-ai/trinity-large-preview:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 3000,
    })

    const raw = completion.choices[0]?.message?.content || ''
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return NextResponse.json({ error: 'Failed to generate video script' }, { status: 500 })

    const videoData = JSON.parse(jsonMatch[0])

    return NextResponse.json({
      title: videoData.title,
      slides: videoData.slides,
      notebookTitle: notebook.title,
    })
  } catch (error) {
    console.error('Video generation error:', error)
    return NextResponse.json({ error: 'Video generation failed' }, { status: 500 })
  }
}
