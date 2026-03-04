import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { getAnthropic } from '@/lib/anthropic'
import { searchChunks } from '@/lib/pinecone'
import { generateEmbedding } from '@/lib/openai'

type GenerationType = 'study-guide' | 'faq' | 'flashcards' | 'quiz' | 'summary'

const PROMPTS: Record<GenerationType, string> = {
  'study-guide': `Create a comprehensive study guide from these notes. Include:
- Key concepts with definitions
- Important formulas or rules (if any)
- Main topics as numbered sections with bullet point details
- A quick-review summary at the end
Format with clear headers (##) and bullet points.`,

  'faq': `Generate 10 exam-style frequently asked questions with detailed answers based on these notes.
Format each as:
**Q1: [Question]**
A: [Detailed answer]`,

  'flashcards': `Create 15 flashcard pairs covering the most important concepts from these notes.
Format each as:
**Card [N]**
Q: [Question or term]
A: [Answer or definition]`,

  'quiz': `Create a 10-question multiple-choice quiz from these notes.
Format each question as:
**Q[N]: [Question]**
A) [Option]
B) [Option]
C) [Option]
D) [Option]
✓ Correct: [Letter]`,

  'summary': `Write a clear, easy-to-understand summary of these notes.
- Use simple language a student can quickly read before an exam
- Organize by topic with short paragraphs
- Highlight the 5 most important points at the end`,
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const { type }: { type: GenerationType } = await req.json()
    if (!type || !PROMPTS[type]) {
      return NextResponse.json({ error: 'Invalid type. Use: study-guide, faq, flashcards, quiz, summary' }, { status: 400 })
    }

    await connectDB()
    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    // Use a generic embedding to retrieve broad content from the notebook
    const broadEmbedding = await generateEmbedding('important concepts key topics main ideas summary')
    const docIds = notebook.documents.map((d: any) => d.toString())
    const filter = docIds.length > 0 ? { documentId: { $in: docIds } } : {}
    const chunks = await searchChunks(broadEmbedding, filter, 25)

    if (chunks.length === 0) {
      return NextResponse.json({ error: 'No indexed content found in this notebook. Upload and index documents first.' }, { status: 404 })
    }

    const context = chunks.map((c: any) => c.metadata?.text ?? '').join('\n\n')

    const anthropic = getAnthropic()
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{
        role: 'user',
        content: `${PROMPTS[type]}\n\nNotes:\n${context}`,
      }],
    })

    const content = response.content[0].type === 'text' ? response.content[0].text : ''
    return NextResponse.json({ content, type, notebookId: id })
  } catch (error) {
    console.error('Generate error:', error)
    return NextResponse.json({ error: 'Generation failed' }, { status: 500 })
  }
}
