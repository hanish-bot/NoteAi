'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

export default function PublicNotebookPage() {
  const { id } = useParams()
  const [notebook, setNotebook] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/explore/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error)
        else setNotebook(d)
        setLoading(false)
      })
      .catch(() => { setError('Failed to load'); setLoading(false) })
  }, [id])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#0F0F23' }}>
      <p style={{ color: '#94A3B8' }}>Loading...</p>
    </div>
  )

  if (error) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#0F0F23' }}>
      <div className="text-center">
        <p className="text-4xl mb-3">🔒</p>
        <p className="text-white font-medium">Notebook not found or not public</p>
        <Link href="/explore" className="text-sm mt-2 inline-block" style={{ color: '#6366F1' }}>← Back to Explore</Link>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen p-8 max-w-4xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <Link href="/explore" className="text-sm mb-6 inline-flex items-center gap-1 transition-all" style={{ color: '#94A3B8' }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#A5B4FC' }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#94A3B8' }}
      >
        ← Explore
      </Link>

      {/* Header card */}
      <div className="rounded-2xl p-6 mb-6" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1))', border: '1px solid rgba(99,102,241,0.25)' }}>
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            📓
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white mb-1">{notebook.name}</h1>
            {notebook.subject && <p className="text-sm font-medium mb-1" style={{ color: '#A5B4FC' }}>{notebook.subject}</p>}
            {notebook.description && <p className="text-sm" style={{ color: '#94A3B8' }}>{notebook.description}</p>}
            <div className="flex gap-2 mt-3 flex-wrap">
              {notebook.semester && (
                <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(99,102,241,0.2)', color: '#A5B4FC' }}>
                  Semester {notebook.semester}
                </span>
              )}
              <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(99,102,241,0.2)', color: '#A5B4FC' }}>
                {notebook.documents?.length || 0} documents
              </span>
              <span className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(16,185,129,0.2)', color: '#34D399' }}>
                🌐 Public
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Documents */}
      <h2 className="text-lg font-semibold text-white mb-3">📄 Notes & Documents</h2>
      {notebook.documents?.length === 0 && (
        <p className="text-sm" style={{ color: '#94A3B8' }}>Koi document nahi hai abhi.</p>
      )}
      <div className="space-y-3">
        {notebook.documents?.map((doc: any, i: number) => (
          <div key={i} className="rounded-2xl p-4 transition-all" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.15)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm">📄</span>
              <p className="font-medium text-white text-sm">{doc.title}</p>
            </div>
            {doc.extractedText && (
              <p className="text-xs leading-relaxed" style={{ color: '#94A3B8' }}>
                {doc.extractedText.slice(0, 300)}{doc.extractedText.length > 300 ? '...' : ''}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
