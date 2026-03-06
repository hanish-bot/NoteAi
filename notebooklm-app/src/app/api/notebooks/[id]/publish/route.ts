import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    await connectDB()

    const notebook = await Notebook.findById(id)
    if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Only owner can toggle publish
    if (notebook.ownerId.toString() !== (session.user as any).id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    notebook.isPublic = !notebook.isPublic
    await notebook.save()

    return NextResponse.json({ isPublic: notebook.isPublic })
  } catch (error) {
    console.error('Publish toggle error:', error)
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}
