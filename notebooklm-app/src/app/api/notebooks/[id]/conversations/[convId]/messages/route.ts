import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Conversation from '@/models/Conversation'
import Message from '@/models/Message'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; convId: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { convId } = await params
  await connectDB()

  const convo = await Conversation.findById(convId)
  if (!convo) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (convo.userId.toString() !== (session.user as any).id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const messages = await Message.find({ conversationId: convId })
    .sort({ createdAt: 1 })
    .lean()

  return NextResponse.json({ messages, conversationId: convId })
}
