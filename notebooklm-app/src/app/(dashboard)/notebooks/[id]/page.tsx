import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import '@/models/Document' // register Doc model for populate
import { notFound } from 'next/navigation'
import { NotebookChat } from '@/components/NotebookChat'

export default async function NotebookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ convId?: string }>
}) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const { convId } = await searchParams

  // Guard: "new" is handled by /notebooks/new/page.tsx static route
  if (id === 'new') notFound()

  await connectDB()
  const raw = await Notebook.findById(id).populate('documents').lean()
  if (!raw) notFound()

  // Fully serialize — removes Mongoose ObjectId / Buffer toJSON issues
  const notebook = JSON.parse(JSON.stringify(raw))

  return (
    <NotebookChat
      notebook={notebook as any}
      userId={(session!.user as any).id}
      initialConversationId={convId}
    />
  )
}
