import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import User from '@/models/User'
import Doc from '@/models/Document'
import Notebook from '@/models/Notebook'
import Message from '@/models/Message'
import Feedback from '@/models/Feedback'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = session.user as any
  if (user.role !== 'admin' && user.role !== 'teacher') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await connectDB()

  const [
    totalUsers,
    totalDocs,
    totalNotebooks,
    totalMessages,
    indexedDocs,
    failedDocs,
    avgRating,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    Doc.countDocuments(),
    Notebook.countDocuments(),
    Message.countDocuments({ role: 'user' }),
    Doc.countDocuments({ status: 'indexed' }),
    Doc.countDocuments({ status: 'failed' }),
    Feedback.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' } } }]),
    Message.find({ role: 'user' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('content createdAt')
      .lean(),
  ])

  // Top subjects by document count
  const topSubjects = await Doc.aggregate([
    { $match: { subject: { $exists: true, $ne: null } } },
    { $group: { _id: '$subject', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
  ])

  // Docs by status breakdown
  const docsByStatus = await Doc.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ])

  // Users by role
  const usersByRole = await User.aggregate([
    { $group: { _id: '$role', count: { $sum: 1 } } },
  ])

  return NextResponse.json({
    overview: {
      totalUsers,
      totalDocs,
      totalNotebooks,
      totalQueries: totalMessages,
      indexedDocs,
      failedDocs,
      avgRating: avgRating[0]?.avg?.toFixed(1) ?? 'N/A',
    },
    topSubjects,
    docsByStatus,
    usersByRole,
    recentQueries: recentActivity,
  })
}
