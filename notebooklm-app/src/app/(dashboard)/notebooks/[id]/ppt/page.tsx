'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { PPTPreview } from '@/components/PPTPreview'
import { PPTStylePicker } from '@/components/PPTStylePicker'

export default function PPTPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState('')
  const [slideCount, setSlideCount] = useState(8)
  const [selectedStyle, setSelectedStyle] = useState('dark-pro')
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
        body: JSON.stringify({ topic, slideCount, style: selectedStyle }),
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
    <div className="min-h-screen p-8 max-w-5xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <h1 className="text-2xl font-bold text-white mb-2">📊 Generate PPT</h1>
      <p className="mb-6" style={{ color: '#94A3B8' }}>AI apke notes se professional presentation banayega</p>

      {!result && (
        <div className="rounded-2xl p-6 mb-6" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>Topic (optional)</label>
              <input
                type="text"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Thermodynamics, Chapter 3..."
                className="w-full rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>
                Number of slides: <span style={{ color: '#A5B4FC' }}>{slideCount}</span>
              </label>
              <input
                type="range" min={4} max={15} value={slideCount}
                onChange={e => setSlideCount(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            <PPTStylePicker selected={selectedStyle} onChange={setSelectedStyle} />

            <button
              onClick={generate}
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition-all"
              style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: loading ? 'none' : '0 0 20px rgba(99,102,241,0.4)' }}
            >
              {loading ? '⏳ Generating...' : '✨ Generate Presentation'}
            </button>
            {error && <p className="text-red-400 text-sm">{error}</p>}
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">📽 {result.title}</h2>
            <button onClick={() => setResult(null)} className="text-sm" style={{ color: '#94A3B8' }}>← New PPT</button>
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
