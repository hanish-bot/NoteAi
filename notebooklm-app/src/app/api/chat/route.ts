import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import { generateEmbedding } from '@/lib/openai'
import { searchChunksWithQualityFilter } from '@/lib/pinecone'
import { getAnthropic } from '@/lib/anthropic'
import Conversation from '@/models/Conversation'
import Message from '@/models/Message'
import Feedback from '@/models/Feedback'
import Notebook from '@/models/Notebook'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { query, conversationId, notebookId, semesterFilter, subjectFilter } = await req.json()
    if (!query || !notebookId) {
      return NextResponse.json({ error: 'query and notebookId are required' }, { status: 400 })
    }

    await connectDB()

    // Resolve or create conversation
    let convo = conversationId
      ? await Conversation.findById(conversationId)
      : await Conversation.create({ notebookId, userId: (session.user as any).id })

    if (!convo) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })

    // Get notebook document IDs for filtering
    const notebook = await Notebook.findById(notebookId)
    const docIds = notebook?.documents.map((d: any) => d.toString()) ?? []

    // 1. Embed the query
    const queryEmbedding = await generateEmbedding(query)

    // 2. Build Pinecone filter
    const filter: Record<string, any> = {}
    if (docIds.length > 0) filter.documentId = { $in: docIds }
    if (semesterFilter) filter.semester = semesterFilter
    if (subjectFilter) filter.subject = subjectFilter

    // 3. Retrieve relevant chunks with quality filtering
    const chunks = await searchChunksWithQualityFilter(queryEmbedding, filter, 15)

    // 4. Build context from chunks
    const context = chunks
      .map(c => `[Source: ${c.metadata?.title ?? 'Unknown'}]\n${c.metadata?.text ?? ''}`)
      .join('\n\n---\n\n')

    // 5. Load recent conversation history (last 8 messages)
    const history = await Message.find({ conversationId: convo._id })
      .sort({ createdAt: 1 })
      .limit(8)

    // 6. Fetch few-shot examples from highly-rated past answers
    const goodExamples = await Feedback.find({ isGoodExample: true })
      .sort({ rating: -1 })
      .limit(3)
      .lean()
    const examplesText = goodExamples.length > 0
      ? '\n\nExamples of good answers:\n' + goodExamples.map((e: any) => `Q: ${e.query}\nA: ${e.answer}`).join('\n\n')
      : ''

    // 7. Build system prompt
    const systemPrompt = `You are a helpful study assistant for college students. 
Answer questions using ONLY the provided notes context below.
- Cite the source document by name when referencing information
- Simplify complex concepts into easy-to-understand language
- Use bullet points and short paragraphs for readability
- If the answer is not in the provided context, say "I don't see this in your notes — try uploading relevant notes."${examplesText}`

    // 8. Build messages array with conversation history
    const messages: Array<{ role: 'user' | 'assistant'; content: string }> = [
      ...history.map((m: any) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      {
        role: 'user',
        content: `Notes Context:\n${context || 'No relevant notes found.'}\n\nQuestion: ${query}`,
      },
    ]

    // 9. Save user message first
    await Message.create({ conversationId: convo._id, role: 'user', content: query })

    // 10. Stream Claude response
    const anthropic = getAnthropic()
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages,
    })

    const usedChunkIds = chunks.map(c => c.id)
    const sources = chunks.slice(0, 5).map(c => ({
      documentId: c.metadata?.documentId ?? '',
      title: c.metadata?.title ?? 'Unknown',
      excerpt: (c.metadata?.text as string ?? '').slice(0, 200),
    }))

    // Buffer full response to save to DB
    let fullResponse = ''

    const readable = new ReadableStream({
      async start(controller) {
        try {
          // First chunk: send metadata (conversationId + sources)
          const meta = JSON.stringify({ conversationId: convo._id.toString(), sources }) + '\n'
          controller.enqueue(new TextEncoder().encode(meta))

          for await (const event of stream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              const text = event.delta.text
              fullResponse += text
              controller.enqueue(new TextEncoder().encode(text))
            }
          }

          // Save assistant message after stream completes
          await Message.create({
            conversationId: convo._id,
            role: 'assistant',
            content: fullResponse,
            sources,
            usedChunkIds,
            userQuery: query,
          })

          controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
        'X-Conversation-Id': convo._id.toString(),
      },
    })
  } catch (error) {
    console.error('Chat error:', error)
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 })
  }
}
