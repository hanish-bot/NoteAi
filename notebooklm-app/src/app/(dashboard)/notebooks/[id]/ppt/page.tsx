'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { PPTPreview } from '@/components/PPTPreview'

export default function PPTPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState('')
  const [slideCount, setSlideCount] = useState(8)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/ppt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, slideCount }),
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
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">📊 Generate PPT</h1>
      <p className="text-gray-500 mb-6">AI apke notes se professional presentation banayega</p>

      {!result && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Topic (optional)</label>
              <input
                type="text"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Thermodynamics, Chapter 3..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of slides: {slideCount}</label>
              <input
                type="range" min={4} max={15} value={slideCount}
                onChange={e => setSlideCount(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <button
              onClick={generate}
              disabled={loading}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? '⏳ Generating...' : '✨ Generate Presentation'}
            </button>
            {error && <p className="text-red-500 text-sm">{error}</p>}
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-800">📽 {result.title}</h2>
            <button onClick={() => setResult(null)} className="text-sm text-gray-500 hover:text-gray-700">← New PPT</button>
          </div>
          <PPTPreview
            slides={result.slides}
            title={result.title}
            pptxBase64={result.pptxBase64}
            filename={result.filename}
          />
        </>
      )}
    </div>
  )
}
