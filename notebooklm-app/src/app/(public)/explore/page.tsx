'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

interface PublicNotebook {
  _id: string
  name: string
  subject: string
  description: string
  semester?: number
  docCount: number
  ownerName: string
  updatedAt: string
}

export default function ExplorePage() {
  const [notebooks, setNotebooks] = useState<PublicNotebook[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetch('/api/explore')
      .then(r => r.json())
      .then(d => { setNotebooks(d.notebooks || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const filtered = notebooks.filter(n =>
    n.name.toLowerCase().includes(search.toLowerCase()) ||
    (n.subject?.toLowerCase() || '').includes(search.toLowerCase())
  )

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            ✦
          </div>
          <h1 className="text-2xl font-bold text-white">NoteAI Explore</h1>
        </div>
        <p style={{ color: '#94A3B8' }}>Community ke published notebooks — freely browse karo</p>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="🔍 Search by name or subject..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-md rounded-2xl px-4 py-2.5 text-sm text-white focus:outline-none mb-6"
        style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.3)' }}
      />

      {loading && (
        <p style={{ color: '#94A3B8' }}>Loading notebooks...</p>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-20">
          <p className="text-4xl mb-3">📚</p>
          <p className="text-white font-medium">Koi public notebook nahi mila</p>
          <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>Pehle koi publish kare!</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(nb => (
          <Link
            key={nb._id}
            href={`/explore/${nb._id}`}
            className="block rounded-2xl p-5 transition-all"
            style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.15)' }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.4)'
              ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.15)'
              ;(e.currentTarget as HTMLElement).style.transform = ''
            }}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
                📓
              </div>
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(99,102,241,0.2)', color: '#A5B4FC' }}>
                {nb.docCount} docs
              </span>
            </div>
            <h3 className="font-semibold text-white text-sm mb-1 truncate">{nb.name}</h3>
            {nb.subject && <p className="text-xs mb-1" style={{ color: '#A5B4FC' }}>{nb.subject}</p>}
            {nb.semester && <p className="text-xs mb-2" style={{ color: '#64748B' }}>Sem {nb.semester}</p>}
            {nb.description && <p className="text-xs line-clamp-2 mb-2" style={{ color: '#64748B' }}>{nb.description}</p>}
            <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '1px solid rgba(99,102,241,0.1)' }}>
              <p className="text-xs" style={{ color: '#64748B' }}>by {nb.ownerName}</p>
              <p className="text-xs" style={{ color: '#64748B' }}>
                {new Date(nb.updatedAt).toLocaleDateString('en-IN')}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
