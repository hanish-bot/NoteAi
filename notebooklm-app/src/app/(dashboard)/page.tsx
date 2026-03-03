import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { NotebookGrid } from '@/components/NotebookGrid'

export default async function HomePage() {
  const session = await getServerSession(authOptions)
  await connectDB()
  const notebooks = await Notebook.find({ ownerId: (session!.user as any).id })
    .sort({ updatedAt: -1 })
    .lean()

  return (
    <div className="p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Notebooks</h1>
            <p className="text-gray-500 text-sm mt-1">Ask questions about your semester notes</p>
          </div>
        </div>
        <NotebookGrid notebooks={notebooks as any} />
      </div>
    </div>
  )
}
