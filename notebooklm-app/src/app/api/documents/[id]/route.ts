import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Doc, { DocChunk } from '@/models/Document'
import Notebook from '@/models/Notebook'
import { deleteChunksByDocumentId } from '@/lib/pinecone'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  const doc = await Doc.findById(id)
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ doc })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Called by N8N webhook to update processing status
  const { id } = await params
  const { status, totalChunks } = await req.json()
  await connectDB()
  const doc = await Doc.findByIdAndUpdate(
    id,
    { status, ...(totalChunks !== undefined && { totalChunks }) },
    { new: true }
  )
  return NextResponse.json({ doc })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()

  const doc = await Doc.findById(id)
  if (!doc) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Only owner or admin can delete
  const userId = (session.user as any).id
  const userRole = (session.user as any).role
  if (doc.uploadedBy.toString() !== userId && userRole !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Remove from notebook.documents array
  if (doc.notebookId) {
    await Notebook.findByIdAndUpdate(doc.notebookId, { $pull: { documents: doc._id } })
  }

  // Delete chunks from MongoDB
  await DocChunk.deleteMany({ documentId: doc._id })

  // Delete vectors from Pinecone
  await deleteChunksByDocumentId(id)

  // Delete document record
  await Doc.findByIdAndDelete(id)

  return NextResponse.json({ success: true })
}
