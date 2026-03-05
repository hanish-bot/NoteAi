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
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-gray-900">🧠 Mind Map</h1>
        {result && (
          <button onClick={() => setResult(null)} className="text-sm text-gray-500 hover:text-gray-700">
            ← Regenerate
          </button>
        )}
      </div>
      <p className="text-gray-500 mb-6">Apke notes ka interactive mind map</p>

      {!result && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 max-w-md">
          <p className="text-gray-600 text-sm mb-4">AI apke poore notebook ke notes se ek hierarchical mind map banayega.</p>
          <button
            onClick={generate}
            disabled={loading}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? '⏳ Generating...' : '✨ Generate Mind Map'}
          </button>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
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
