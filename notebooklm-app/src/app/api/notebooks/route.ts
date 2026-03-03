import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectDB()
  const notebooks = await Notebook.find({ ownerId: (session.user as any).id }).sort({ updatedAt: -1 })
  return NextResponse.json({ notebooks })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { name, description, semester, subject } = await req.json()
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })
  await connectDB()
  const notebook = await Notebook.create({
    name,
    description,
    semester,
    subject,
    ownerId: (session.user as any).id,
  })
  return NextResponse.json({ notebook }, { status: 201 })
}
