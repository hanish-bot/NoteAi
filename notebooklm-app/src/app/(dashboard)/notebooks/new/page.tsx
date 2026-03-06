'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewNotebookPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [semester, setSemester] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate() {
    if (!name.trim()) { setError('Notebook ka naam zaroori hai'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/notebooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), subject, description, semester: semester ? Number(semester) : undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create')
      router.push(`/notebooks/${data.notebook._id}`)
    } catch (e: any) {
      setError(e.message)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: '#0F0F23' }}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            📓
          </div>
          <h1 className="text-2xl font-bold text-white">New Notebook</h1>
          <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>Apna naya study notebook banao</p>
        </div>

        {/* Form */}
        <div className="rounded-2xl p-6 space-y-4" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>
              Notebook Name <span style={{ color: '#F87171' }}>*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Physics Semester 3"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none transition-all"
              style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>Subject</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Organic Chemistry, Data Structures"
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
              style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>Semester</label>
            <input
              type="number"
              value={semester}
              onChange={e => setSemester(e.target.value)}
              placeholder="e.g. 3"
              min={1} max={8}
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
              style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>Description <span style={{ color: '#64748B' }}>(optional)</span></label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Iss notebook ke baare mein kuch likhna ho to..."
              rows={3}
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none resize-none"
              style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
            />
          </div>

          {error && (
            <p className="text-sm rounded-xl p-2.5" style={{ color: '#F87171', backgroundColor: 'rgba(239,68,68,0.1)' }}>
              ❌ {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              onClick={() => router.push('/')}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: '#94A3B8' }}
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={loading || !name.trim()}
              className="flex-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-all"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: '0 4px 15px rgba(99,102,241,0.3)' }}
            >
              {loading ? '⏳ Creating...' : '✨ Create Notebook'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
