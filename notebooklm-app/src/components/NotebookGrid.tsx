'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, Plus, Loader2 } from 'lucide-react'

interface Notebook { _id: string; name: string; description?: string; semester?: number; subject?: string; documents: string[]; updatedAt: string }

export function NotebookGrid({ notebooks }: { notebooks: Notebook[] }) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', semester: '', subject: '' })

  async function createNotebook(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    const res = await fetch('/api/notebooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, semester: form.semester ? Number(form.semester) : undefined }),
    })
    const data = await res.json()
    setCreating(false)
    setShowForm(false)
    router.push(`/notebooks/${data.notebook._id}`)
  }

  return (
    <div>
      {/* Create notebook form */}
      {showForm ? (
        <form onSubmit={createNotebook} className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 shadow-sm">
          <h2 className="font-semibold text-gray-900 mb-4">New Notebook</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <input placeholder="Notebook name (e.g. Semester 3 — Maths)" required
                value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <input placeholder="Subject (optional)" value={form.subject}
              onChange={e => setForm(p => ({...p, subject: e.target.value}))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <input type="number" placeholder="Semester (1-8)" min="1" max="8" value={form.semester}
              onChange={e => setForm(p => ({...p, semester: e.target.value}))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="flex gap-3 mt-4">
            <button type="submit" disabled={creating}
              className="bg-indigo-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
              {creating && <Loader2 size={14} className="animate-spin" />}
              Create
            </button>
            <button type="button" onClick={() => setShowForm(false)}
              className="text-gray-500 hover:text-gray-700 text-sm px-4 py-2">Cancel</button>
          </div>
        </form>
      ) : (
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-2 mb-6 bg-indigo-600 text-white rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus size={16} /> New Notebook
        </button>
      )}

      {/* Grid */}
      {notebooks.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No notebooks yet</p>
          <p className="text-sm mt-1">Create your first notebook to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notebooks.map(n => (
            <a key={n._id} href={`/notebooks/${n._id}`}
              className="block bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md hover:border-indigo-300 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                  <BookOpen size={18} className="text-indigo-500" />
                </div>
                {n.semester && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">Sem {n.semester}</span>}
              </div>
              <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">{n.name}</h3>
              {n.subject && <p className="text-xs text-gray-500">{n.subject}</p>}
              <p className="text-xs text-gray-400 mt-2">{n.documents.length} document{n.documents.length !== 1 ? 's' : ''}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
