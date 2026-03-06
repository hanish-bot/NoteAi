import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import Doc from '@/models/Document'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()

  const notebook = await Notebook.findById(id).select('documents ownerId').lean() as any
  if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const docs = await Doc.find({ _id: { $in: notebook.documents } })
    .select('title fileName fileType status totalChunks createdAt subject semester')
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json({ docs })
}
