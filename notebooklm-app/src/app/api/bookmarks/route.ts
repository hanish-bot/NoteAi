import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Bookmark from '@/models/Bookmark'

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const url = new URL(req.url)
  const page = parseInt(url.searchParams.get('page') ?? '1')
  const limit = parseInt(url.searchParams.get('limit') ?? '20')
  await connectDB()
  const userId = (session.user as any).id
  const [bookmarks, total] = await Promise.all([
    Bookmark.find({ userId })
      .populate('notebookId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Bookmark.countDocuments({ userId }),
  ])
  return NextResponse.json({ bookmarks, total, page, limit })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { query, content, sources, notebookId, conversationId, note } = await req.json()
  if (!query || !content) {
    return NextResponse.json({ error: 'query and content are required' }, { status: 400 })
  }
  await connectDB()
  const bookmark = await Bookmark.create({
    userId: (session.user as any).id,
    query,
    content,
    sources: sources ?? [],
    ...(notebookId && { notebookId }),
    ...(conversationId && { conversationId }),
    ...(note && { note }),
  })
  return NextResponse.json({ bookmark }, { status: 201 })
}
