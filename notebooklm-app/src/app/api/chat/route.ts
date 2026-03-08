import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import { generateEmbedding } from '@/lib/openai'
import { searchChunksWithQualityFilter } from '@/lib/pinecone'
import { getKimi } from '@/lib/kimi'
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
      : await Conversation.create({ notebookId, userId: session.user.id })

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
- If the answer is not in the provided context, say "I don't see this in your notes — try uploading relevant notes."

LANGUAGE RULE (VERY IMPORTANT):
- Detect the language of the user's question automatically
- If the user writes in Hindi (Devanagari), respond in Hindi
- If the user writes in Hinglish (Hindi words in English script, e.g. "notes explain karo"), respond in Hinglish
- If the user writes in English, respond in English
- Never switch language unless the user switches first${examplesText}`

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

    const usedChunkIds = chunks.map(c => c.id)
    const sources = chunks.slice(0, 5).map(c => ({
      documentId: c.metadata?.documentId ?? '',
      title: c.metadata?.title ?? 'Unknown',
      excerpt: (c.metadata?.text as string ?? '').slice(0, 200),
    }))

    // Pre-create the assistant message so we can return its _id in metadata
    const assistantMsg = await Message.create({
      conversationId: convo._id,
      role: 'assistant',
      content: '',
      sources,
      usedChunkIds,
      userQuery: query,
    })

    // Buffer full response to update DB
    let fullResponse = ''

    // 10. Stream response with model fallback
    const kimi = getKimi()
    const kimiMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ]

    // Free models in priority order — first available wins
    const MODELS = [
      'arcee-ai/trinity-large-preview:free',
      'liquid/lfm-2.5-1.2b-instruct:free',
      'google/gemma-3-4b-it:free',
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-12b-it:free',
    ]

    // Try models until one succeeds
    async function tryStream() {
      for (const model of MODELS) {
        try {
          const stream = await kimi.chat.completions.create({
            model,
            max_tokens: 1024,
            messages: kimiMessages,
            stream: true,
          })
          return stream
        } catch (err: any) {
          if (err?.status === 429 || err?.status === 404 || err?.code === 429) {
            console.warn(`Model ${model} unavailable (${err?.status}), trying next...`)
            continue
          }
          throw err
        }
      }
      throw new Error('All models rate-limited. Please try again in a moment.')
    }

    const readable = new ReadableStream({
      async start(controller) {
        try {
          // First chunk: send metadata (conversationId + sources + messageId for rating)
          const meta = JSON.stringify({
            conversationId: convo._id.toString(),
            sources,
            messageId: assistantMsg._id.toString(),
          }) + '\n'
          controller.enqueue(new TextEncoder().encode(meta))

          const stream = await tryStream()

          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || ''
            if (text) {
              fullResponse += text
              controller.enqueue(new TextEncoder().encode(text))
            }
          }

          // Update assistant message with full content
          await Message.findByIdAndUpdate(assistantMsg._id, { content: fullResponse })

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
  } catch (error: any) {
    console.error('Chat error:', error?.message, error?.stack?.split('\n')[1])
    return NextResponse.json({ error: 'Chat failed', detail: error?.message }, { status: 500 })
  }
}
