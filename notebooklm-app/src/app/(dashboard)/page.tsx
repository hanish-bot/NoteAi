import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Notebook from '@/models/Notebook'
import { NotebookGrid } from '@/components/NotebookGrid'

export default async function HomePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect('/login')

  let notebooks: any[] = []
  try {
    await connectDB()
    const raw = await Notebook.find({ ownerId: (session.user as any).id })
      .sort({ updatedAt: -1 })
      .lean()
    notebooks = JSON.parse(JSON.stringify(raw))
  } catch (err) {
    console.error('[HomePage] DB error:', err)
    // Show empty state instead of crashing
  }

  return (
    <div className="p-8" style={{ backgroundColor: '#0F0F23', minHeight: '100vh' }}>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">My Notebooks</h1>
            <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>Apne semester notes se questions poochho</p>
          </div>
        </div>
        <NotebookGrid notebooks={notebooks as any} />
      </div>
    </div>
  )
}
