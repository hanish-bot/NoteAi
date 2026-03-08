import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { generateEmbedding } from '@/lib/openai'
import { searchChunksWithQualityFilter } from '@/lib/pinecone'
import { getKimi } from '@/lib/kimi'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const FALLBACK_MODELS = ['arcee-ai/trinity-large-preview:free','meta-llama/llama-3.3-70b-instruct:free','google/gemma-3-12b-it:free','liquid/lfm-2.5-1.2b-instruct:free','google/gemma-3-4b-it:free']

async function createCompletion(messages: any[], maxTokens: number) {
  const kimi = getKimi()
  for (const model of FALLBACK_MODELS) {
    try { return await kimi.chat.completions.create({ model, max_tokens: maxTokens, messages }) }
    catch (err: any) { if (err?.status === 429 || err?.status === 404) { console.warn(`PYQ: ${model} unavailable`); continue }; throw err }
  }
  throw new Error('All models unavailable')
}

async function extractQuestionsFromText(text: string): Promise<string[]> {
  const res = await createCompletion([{
    role: 'user',
    content: `Extract all exam questions from the following text.
Return ONLY a JSON array of question strings. No numbering, just the question text.
Text:
${text.slice(0, 6000)}

Return format: ["question 1", "question 2", ...]`
  }], 2000)
  const raw = res.choices[0]?.message?.content || '[]'
  const match = raw.match(/\[[\s\S]*\]/)
  if (!match) return []
  try { return JSON.parse(match[0]) } catch { return [] }
}

async function solveQuestion(question: string, docIds: string[]): Promise<{ answer: string; sources: string[] }> {
  const embedding = await generateEmbedding(question)
  const filter: Record<string, any> = {}
  if (docIds.length > 0) filter.documentId = { $in: docIds }

  const chunks = await searchChunksWithQualityFilter(embedding, filter, 8)
  const context = chunks.map(c => `[${c.metadata?.title ?? 'Note'}]: ${c.metadata?.text ?? ''}`).join('\n\n')
  const sources = [...new Set(chunks.map(c => c.metadata?.title as string).filter(Boolean))]

  const res = await createCompletion([
      {
        role: 'system',
        content: `You are an exam answer writer. Answer the question using ONLY the provided notes context.
Write a complete, well-structured exam answer with:
- Introduction (1-2 lines)
- Main points with explanation
- Conclusion (1 line)
Detect the language of the question and answer in the same language (Hindi/English/Hinglish).
If answer not in context, write: "Notes mein yeh topic nahi mila. Please relevant notes upload karein."`
      },
      {
        role: 'user',
        content: `Notes Context:\n${context || 'No relevant notes found.'}\n\nQuestion: ${question}`
      }
  ], 800)

  return {
    answer: res.choices[0]?.message?.content?.trim() || 'Answer generation failed',
    sources
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    await connectDB()

    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    const docIds = notebook.documents.map((d: any) => d.toString())
    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    let rawText = ''

    if (file.type === 'application/pdf') {
      const buffer = Buffer.from(await file.arrayBuffer())
      // Use require to avoid ESM default-export issues with pdf-parse
      const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>
      const parsed = await pdfParse(buffer)
      rawText = parsed.text
    } else if (file.type.startsWith('image/')) {
      // Use GPT-4o Vision to read question paper image
      const bytes = await file.arrayBuffer()
      const base64 = Buffer.from(bytes).toString('base64')
      const res = await openai.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:${file.type};base64,${base64}` } },
            { type: 'text', text: 'Extract all exam questions from this question paper. Return only the question text, numbered.' }
          ]
        }]
      })
      rawText = res.choices[0]?.message?.content || ''
    } else {
      return NextResponse.json({ error: 'Only PDF or image files allowed' }, { status: 400 })
    }

    // Extract questions
    const questions = await extractQuestionsFromText(rawText)
    if (questions.length === 0) {
      return NextResponse.json({ error: 'No questions found in the file' }, { status: 400 })
    }

    // Solve each question (limit to 10 for performance)
    const toSolve = questions.slice(0, 10)
    const answers = await Promise.all(
      toSolve.map(async (q) => {
        const { answer, sources } = await solveQuestion(q, docIds)
        return { question: q, answer, sources }
      })
    )

    return NextResponse.json({ questions: answers, total: questions.length })
  } catch (error: any) {
    console.error('PYQ error:', error)
    return NextResponse.json({ error: error.message || 'PYQ solving failed' }, { status: 500 })
  }
}
