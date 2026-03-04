import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Conversation from '@/models/Conversation'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  const conversations = await Conversation.find({
    notebookId: id,
    userId: (session.user as any).id,
  }).sort({ updatedAt: -1 })
  return NextResponse.json({ conversations })
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  const conversation = await Conversation.create({
    notebookId: id,
    userId: (session.user as any).id,
    title: 'New Conversation',
  })
  return NextResponse.json({ conversation }, { status: 201 })
}
