'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, Plus, Loader2 } from 'lucide-react'

interface Notebook {
  _id: string
  name: string
  description?: string
  semester?: number
  subject?: string
  documents: string[]
  updatedAt: string
  isPublic?: boolean
}

export function NotebookGrid({ notebooks }: { notebooks: Notebook[] }) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', semester: '', subject: '' })

  async function createNotebook(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/notebooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, semester: form.semester ? Number(form.semester) : undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      router.push(`/notebooks/${data.notebook._id}`)
    } catch {
      setCreating(false)
      setShowForm(false)
    }
  }

  const inputStyle = {
    backgroundColor: '#252545',
    border: '1px solid rgba(99,102,241,0.3)',
    color: '#F1F5F9',
  }

  return (
    <div>
      {/* New Notebook Button / Form */}
      <div className="mb-6">
        {showForm ? (
          <form
            onSubmit={createNotebook}
            className="rounded-2xl p-5"
            style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.25)' }}
          >
            <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
              <span className="text-lg">📓</span> New Notebook
            </h2>
            <div className="space-y-3">
              <input
                placeholder="Notebook name *  (e.g. Semester 3 — Maths)"
                required
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                style={inputStyle}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Subject (optional)"
                  value={form.subject}
                  onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                  className="rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                  style={inputStyle}
                />
                <input
                  type="number"
                  placeholder="Semester (1-8)"
                  min="1"
                  max="8"
                  value={form.semester}
                  onChange={e => setForm(p => ({ ...p, semester: e.target.value }))}
                  className="rounded-xl px-3 py-2.5 text-sm focus:outline-none"
                  style={inputStyle}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button
                type="submit"
                disabled={creating || !form.name.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-all"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
              >
                {creating ? <Loader2 size={14} className="animate-spin" /> : '✨'}
                {creating ? 'Creating...' : 'Create Notebook'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2.5 rounded-xl text-sm transition-all"
                style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: '#94A3B8' }}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/notebooks/new')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: '0 4px 15px rgba(99,102,241,0.3)' }}
            >
              <Plus size={16} /> New Notebook
            </button>
          </div>
        )}
      </div>

      {/* Grid */}
      {notebooks.length === 0 ? (
        <div className="text-center py-24">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}
          >
            <BookOpen size={32} style={{ color: '#6366F1', opacity: 0.6 }} />
          </div>
          <p className="font-semibold text-white">Koi notebook nahi hai abhi</p>
          <p className="text-sm mt-1" style={{ color: '#64748B' }}>
            Apna pehla notebook banao aur padhai shuru karo 🚀
          </p>
          <button
            onClick={() => router.push('/notebooks/new')}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
          >
            <Plus size={16} /> Pehla Notebook Banao
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notebooks.map(n => (
            <a
              key={n._id}
              href={`/notebooks/${n._id}`}
              className="block rounded-2xl p-5 transition-all cursor-pointer group"
              style={{
                backgroundColor: '#1A1A35',
                border: '1px solid rgba(99,102,241,0.2)',
                textDecoration: 'none',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget
                el.style.border = '1px solid rgba(99,102,241,0.5)'
                el.style.transform = 'translateY(-2px)'
                el.style.boxShadow = '0 8px 25px rgba(99,102,241,0.15)'
              }}
              onMouseLeave={e => {
                const el = e.currentTarget
                el.style.border = '1px solid rgba(99,102,241,0.2)'
                el.style.transform = 'translateY(0)'
                el.style.boxShadow = 'none'
              }}
            >
              {/* Top row */}
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                  style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.2))', border: '1px solid rgba(99,102,241,0.3)' }}
                >
                  📓
                </div>
                <div className="flex items-center gap-1.5">
                  {n.isPublic && (
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ backgroundColor: 'rgba(16,185,129,0.15)', color: '#34D399' }}
                    >
                      🌐 Public
                    </span>
                  )}
                  {n.semester && (
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ backgroundColor: 'rgba(99,102,241,0.15)', color: '#A5B4FC' }}
                    >
                      Sem {n.semester}
                    </span>
                  )}
                </div>
              </div>

              {/* Name */}
              <h3 className="font-semibold text-white text-sm mb-1 line-clamp-2 leading-snug">
                {n.name}
              </h3>

              {/* Subject */}
              {n.subject && (
                <p className="text-xs mb-2" style={{ color: '#94A3B8' }}>
                  📚 {n.subject}
                </p>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '1px solid rgba(99,102,241,0.1)' }}>
                <span className="text-xs" style={{ color: '#64748B' }}>
                  📄 {n.documents?.length ?? 0} doc{(n.documents?.length ?? 0) !== 1 ? 's' : ''}
                </span>
                <span className="text-xs" style={{ color: '#6366F1' }}>
                  Open →
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
