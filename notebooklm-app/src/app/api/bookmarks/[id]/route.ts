import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Bookmark from '@/models/Bookmark'

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  const bookmark = await Bookmark.findById(id)
  if (!bookmark) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (bookmark.userId.toString() !== (session.user as any).id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  await Bookmark.findByIdAndDelete(id)
  return NextResponse.json({ success: true })
}
