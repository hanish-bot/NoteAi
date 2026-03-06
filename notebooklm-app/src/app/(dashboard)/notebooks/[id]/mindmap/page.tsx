'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { MindMapViewer } from '@/components/MindMapViewer'

export default function MindMapPage() {
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/mindmap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-8 max-w-6xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-white">🧠 Mind Map</h1>
        {result && (
          <button onClick={() => setResult(null)} className="text-sm" style={{ color: '#94A3B8' }}>
            ← Regenerate
          </button>
        )}
      </div>
      <p className="mb-6" style={{ color: '#94A3B8' }}>Apke notes ka interactive mind map</p>

      {!result && (
        <div className="rounded-2xl p-6 mb-6 max-w-md" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>
          <p className="text-sm mb-4" style={{ color: '#94A3B8' }}>AI apke poore notebook ke notes se ek hierarchical mind map banayega.</p>
          <button
            onClick={generate}
            disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition-all"
            style={{ background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: loading ? 'none' : '0 0 20px rgba(16,185,129,0.3)' }}
          >
            {loading ? '⏳ Generating...' : '✨ Generate Mind Map'}
          </button>
          {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
        </div>
      )}

      {result && (
        <div className="relative">
          <MindMapViewer markdown={result.markdown} title={result.notebookTitle} />
        </div>
      )}
    </div>
  )
}
