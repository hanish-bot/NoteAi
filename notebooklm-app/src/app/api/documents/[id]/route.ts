import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Doc from '@/models/Document'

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
