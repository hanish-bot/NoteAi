import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { getAnthropic } from '@/lib/anthropic'
import { generateEmbedding, getOpenAI } from '@/lib/openai'
import { searchChunks } from '@/lib/pinecone'
import { uploadBufferToS3 } from '@/lib/s3'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { notebookId } = await req.json()
    if (!notebookId) return NextResponse.json({ error: 'notebookId is required' }, { status: 400 })

    await connectDB()
    const notebook = await Notebook.findById(notebookId)
    if (!notebook) return NextResponse.json({ error: 'Notebook not found' }, { status: 404 })

    // Get content from notebook
    const broadEmbedding = await generateEmbedding('overview summary key points main topics')
    const docIds = notebook.documents.map((d: any) => d.toString())
    const filter = docIds.length > 0 ? { documentId: { $in: docIds } } : {}
    const chunks = await searchChunks(broadEmbedding, filter, 20)

    if (chunks.length === 0) {
      return NextResponse.json({ error: 'No indexed content found. Upload documents first.' }, { status: 404 })
    }

    const context = chunks.map((c: any) => c.metadata?.text ?? '').join('\n\n')

    // Step 1: Generate podcast script with Claude
    const anthropic = getAnthropic()
    const scriptResponse = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      messages: [{
        role: 'user',
        content: `Write a 2-3 minute engaging podcast-style audio overview of these study notes. 
Write it as a single speaker explaining the key concepts conversationally, as if talking to a student who hasn't read the notes yet.
- Start with a brief intro of what topics will be covered
- Explain 3-5 key concepts clearly and simply
- End with a quick recap of the most important takeaways
- Use natural spoken language (avoid bullet points, use flowing sentences)

Notes:
${context}`,
      }],
    })

    const script = scriptResponse.content[0].type === 'text' ? scriptResponse.content[0].text : ''

    // Step 2: Convert script to audio using OpenAI TTS
    const openai = getOpenAI()
    const audioResponse = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'nova',
      input: script,
      speed: 0.95,
    })

    const audioBuffer = Buffer.from(await audioResponse.arrayBuffer())

    // Step 3: Try to upload to S3, fall back to base64 data URL if S3 not configured
    let audioUrl: string
    if (process.env.AWS_BUCKET && process.env.AWS_ACCESS_KEY_ID !== 'REPLACE_ME') {
      audioUrl = await uploadBufferToS3(audioBuffer, `audio/${notebookId}-${Date.now()}.mp3`, 'audio/mpeg')
    } else {
      // Return as base64 data URL for local development
      const base64 = audioBuffer.toString('base64')
      audioUrl = `data:audio/mpeg;base64,${base64}`
    }

    return NextResponse.json({ audioUrl, script, notebookId })
  } catch (error) {
    console.error('Audio error:', error)
    return NextResponse.json({ error: 'Audio generation failed' }, { status: 500 })
  }
}
