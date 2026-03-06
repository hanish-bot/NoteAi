import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'

export async function GET() {
  try {
    await connectDB()
    const notebooks = await Notebook.find({ isPublic: true })
      .sort({ updatedAt: -1 })
      .limit(50)
      .populate('ownerId', 'name email')
      .lean()

    const result = (notebooks as any[]).map((n) => ({
      _id: n._id,
      name: n.name,
      subject: n.subject || '',
      description: n.description || '',
      semester: n.semester,
      docCount: n.documents?.length || 0,
      ownerName: n.ownerId?.name || 'Anonymous',
      updatedAt: n.updatedAt,
    }))

    return NextResponse.json({ notebooks: result })
  } catch (error) {
    console.error('Explore error:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}
