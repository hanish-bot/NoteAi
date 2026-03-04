import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { notFound } from 'next/navigation'
import { NotebookChat } from '@/components/NotebookChat'

export default async function NotebookPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  await connectDB()
  const notebook = await Notebook.findById(id).populate('documents').lean()
  if (!notebook) notFound()

  return <NotebookChat notebook={notebook as any} userId={(session!.user as any).id} />
}
