import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import '@/models/Document' // register Doc model for populate

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  const notebook = await Notebook.findById(id).populate('documents')
  if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ notebook })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const updates = await req.json()
  await connectDB()
  const notebook = await Notebook.findOneAndUpdate(
    { _id: id, ownerId: (session.user as any).id },
    updates,
    { new: true }
  )
  if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ notebook })
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await connectDB()
  await Notebook.findOneAndDelete({ _id: id, ownerId: (session.user as any).id })
  return NextResponse.json({ success: true })
}
