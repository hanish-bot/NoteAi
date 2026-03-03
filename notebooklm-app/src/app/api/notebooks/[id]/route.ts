import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectDB()
  const notebook = await Notebook.findById(params.id).populate('documents')
  if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ notebook })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const updates = await req.json()
  await connectDB()
  const notebook = await Notebook.findOneAndUpdate(
    { _id: params.id, ownerId: (session.user as any).id },
    updates,
    { new: true }
  )
  if (!notebook) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ notebook })
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectDB()
  await Notebook.findOneAndDelete({ _id: params.id, ownerId: (session.user as any).id })
  return NextResponse.json({ success: true })
}
