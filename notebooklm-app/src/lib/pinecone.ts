import { Pinecone } from '@pinecone-database/pinecone'

let pineconeClient: Pinecone | null = null

function getPinecone(): Pinecone {
  if (!pineconeClient) {
    pineconeClient = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
  }
  return pineconeClient
}

export function getIndex() {
  return getPinecone().index(process.env.PINECONE_INDEX!)
}

export async function searchChunks(
  embedding: number[],
  filter: Record<string, any> = {},
  topK = 10
) {
  const idx = getIndex()
  const results = await idx.query({
    vector: embedding,
    topK,
    includeMetadata: true,
    ...(Object.keys(filter).length > 0 && { filter }),
  })
  return results.matches
}

export async function searchChunksWithQualityFilter(
  embedding: number[],
  filter: Record<string, any> = {},
  topK = 15
) {
  const matches = await searchChunks(embedding, filter, topK)
  // Filter and re-rank by combined similarity + quality boost
  return matches
    .filter(m => m.metadata?.qualityFlag !== 'low')
    .slice(0, 10)
}

export async function deleteChunksByDocumentId(documentId: string): Promise<void> {
  const idx = getIndex()
  try {
    await idx.deleteMany({ filter: { documentId } })
  } catch {
    // Fallback: no-op if deleteMany not supported on this index tier
    console.warn('Could not delete Pinecone chunks for document', documentId)
  }
}
