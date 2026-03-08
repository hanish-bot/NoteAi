import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Conversation from '@/models/Conversation'
import Message from '@/models/Message'

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const url = new URL(req.url)
    const page = parseInt(url.searchParams.get('page') ?? '1')
    const limit = parseInt(url.searchParams.get('limit') ?? '20')
    await connectDB()
    const userId = (session.user as any).id

    const conversations = await Conversation.find({ userId })
      .populate('notebookId', 'name semester subject')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    // Get message counts for each conversation
    const convIds = conversations.map((c: any) => c._id)
    const counts = await Message.aggregate([
      { $match: { conversationId: { $in: convIds } } },
      { $group: { _id: '$conversationId', count: { $sum: 1 } } },
    ])
    const countMap = Object.fromEntries(counts.map((c: any) => [c._id.toString(), c.count]))

    const result = conversations.map((c: any) => ({
      ...c,
      messageCount: countMap[c._id.toString()] ?? 0,
    }))

    const total = await Conversation.countDocuments({ userId })
    return NextResponse.json({ conversations: result, total })
  } catch (err: any) {
    console.error('[conversations GET]', err)
    return NextResponse.json({ error: err?.message ?? 'Server error', conversations: [], total: 0 }, { status: 500 })
  }
}
