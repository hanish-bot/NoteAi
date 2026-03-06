import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import Document from '@/models/Document'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await connectDB()

    const notebook = await Notebook.findOne({ _id: id, isPublic: true }).lean() as any
    if (!notebook) return NextResponse.json({ error: 'Not found or not public' }, { status: 404 })

    const docs = await Document.find({ _id: { $in: notebook.documents } })
      .select('title extractedText createdAt')
      .lean()

    return NextResponse.json({
      _id: notebook._id,
      name: notebook.name,
      subject: notebook.subject,
      description: notebook.description,
      semester: notebook.semester,
      documents: docs,
      updatedAt: notebook.updatedAt,
    })
  } catch (error) {
    console.error('Public notebook error:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}
