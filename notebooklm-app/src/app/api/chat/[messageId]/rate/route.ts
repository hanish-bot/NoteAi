import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Message from '@/models/Message'
import Feedback from '@/models/Feedback'
import { DocChunk } from '@/models/Document'

export async function POST(req: Request, { params }: { params: Promise<{ messageId: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { messageId } = await params
    const { rating, comment } = await req.json()
    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'rating must be 1-5' }, { status: 400 })
    }

    await connectDB()
    const message = await Message.findById(messageId)
    if (!message) return NextResponse.json({ error: 'Message not found' }, { status: 404 })

    await Feedback.create({
      messageId: message._id,
      userId: (session.user as any).id,
      query: message.userQuery ?? '',
      answer: message.content,
      rating,
      comment,
      usedChunkIds: message.usedChunkIds ?? [],
      usedDocumentIds: message.sources?.map((s: any) => s.documentId) ?? [],
      isGoodExample: rating >= 4,
      isFlagged: rating <= 2,
    })

    // Adjust chunk quality scores
    if (message.usedChunkIds?.length) {
      if (rating <= 2) {
        await DocChunk.updateMany(
          { vectorId: { $in: message.usedChunkIds } },
          { $inc: { negativeRatings: 1 } }
        )
      } else if (rating >= 4) {
        await DocChunk.updateMany(
          { vectorId: { $in: message.usedChunkIds } },
          { $inc: { positiveRatings: 1 } }
        )
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Rating failed' }, { status: 500 })
  }
}
