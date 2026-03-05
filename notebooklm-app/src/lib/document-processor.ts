import { getIndex } from './pinecone'
import { generateEmbedding } from './openai'

const CHUNK_SIZE = 500   // words per chunk
const CHUNK_OVERLAP = 50 // overlap between chunks

// ─── Text Extraction ────────────────────────────────────────────────────────

export async function extractText(buffer: Buffer, fileType: string): Promise<string> {
  if (fileType === 'pdf') {
    // Use require to avoid ESM default-export issues with pdf-parse
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>
    const data = await pdfParse(buffer)
    return data.text
  }

  if (fileType === 'docx') {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }

  if (fileType === 'txt') {
    return buffer.toString('utf-8')
  }

  // PPTX or unknown: strip binary noise, return readable chars
  return buffer.toString('utf-8').replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s{3,}/g, ' ')
}

// ─── Chunking ────────────────────────────────────────────────────────────────

export function chunkText(text: string): string[] {
  const words = text.split(/\s+/).filter(w => w.length > 0)
  const chunks: string[] = []

  for (let i = 0; i < words.length; i += CHUNK_SIZE - CHUNK_OVERLAP) {
    const chunk = words.slice(i, i + CHUNK_SIZE).join(' ')
    if (chunk.trim().length > 100) {  // skip tiny chunks
      chunks.push(chunk.trim())
    }
  }

  return chunks
}

// ─── Full Pipeline ────────────────────────────────────────────────────────────

export interface ProcessDocumentParams {
  documentId: string
  buffer: Buffer
  fileType: string
  title: string
  semester?: number
  subject?: string
  chapter?: string
  notebookId?: string
}

export async function processDocument(params: ProcessDocumentParams): Promise<{ chunks: number }> {
  const { documentId, buffer, fileType, title, semester, subject, chapter, notebookId } = params

  // 1. Extract text
  const rawText = await extractText(buffer, fileType)
  if (!rawText || rawText.trim().length < 20) {
    throw new Error('Could not extract readable text from document')
  }

  // 2. Chunk
  const chunks = chunkText(rawText)
  if (chunks.length === 0) throw new Error('No chunks generated from document')

  // 3. Embed + upsert to Pinecone in batches of 20
  const index = getIndex()
  const chunkRecords: Array<{ documentId: string; chunkIndex: number; text: string; tokens: number; vectorId: string }> = []

  const BATCH = 20
  for (let i = 0; i < chunks.length; i += BATCH) {
    const batch = chunks.slice(i, i + BATCH)
    const records = await Promise.all(
      batch.map(async (text, j) => {
        const idx = i + j
        const vectorId = `${documentId}-chunk-${idx}`
        const embedding = await generateEmbedding(text)

        chunkRecords.push({
          documentId,
          chunkIndex: idx,
          text,
          tokens: text.split(/\s+/).length,
          vectorId,
        })

        return {
          id: vectorId,
          values: embedding,
          metadata: {
            documentId,
            chunkIndex: idx,
            text: text.slice(0, 1000),   // Pinecone metadata limit
            title,
            ...(semester !== undefined && { semester }),
            ...(subject && { subject }),
            ...(chapter && { chapter }),
            ...(notebookId && { notebookId }),
          },
        }
      })
    )
    // Pinecone SDK v4+ requires { records: [...] }
    await index.upsert({ records })
  }

  // 4. Save chunk records to MongoDB
  const { connectDB } = await import('./mongodb')
  const { DocChunk } = await import('@/models/Document')
  await connectDB()
  await DocChunk.insertMany(chunkRecords)

  return { chunks: chunks.length }
}
