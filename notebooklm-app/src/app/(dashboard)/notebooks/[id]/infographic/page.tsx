'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'

const InfographicViewer = dynamic(() => import('@/components/InfographicViewer'), { ssr: false })

export default function InfographicPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/infographic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate')
      setResult(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-white">🖼 Infographic Generator</h1>
        {result && (
          <button onClick={() => setResult(null)} className="text-sm transition-colors" style={{ color: '#94A3B8' }}>
            ← New Infographic
          </button>
        )}
      </div>
      <p className="mb-6 text-sm" style={{ color: '#94A3B8' }}>
        AI apke notes se visual infographic banayega — Canvas-based, HD PNG download karo
      </p>

      {/* Input Form */}
      {!result && (
        <div className="rounded-2xl p-6 mb-6 max-w-lg" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>
                Topic <span style={{ color: '#64748B' }}>(optional — leave blank for full notes)</span>
              </label>
              <input
                type="text"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Cell Division, Indian Independence, SQL Joins..."
                className="w-full rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
                style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
                onKeyDown={e => e.key === 'Enter' && !loading && generate()}
              />
            </div>

            {/* Features */}
            <div className="rounded-xl p-4 space-y-2" style={{ backgroundColor: 'rgba(245,158,11,0.07)', border: '1px solid rgba(245,158,11,0.2)' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#F59E0B' }}>Features</p>
              {[
                '🎨 Dark premium design with color-coded sections',
                '📊 Key stats bar with important numbers',
                '🖼 800px wide HD PNG — print or share anywhere',
                '⚡ AI-generated structure from your notes',
              ].map((f, i) => (
                <p key={i} className="text-sm" style={{ color: '#94A3B8' }}>{f}</p>
              ))}
            </div>

            <button
              onClick={generate}
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition-all"
              style={{
                background: 'linear-gradient(135deg, #F59E0B, #F97316)',
                boxShadow: loading ? 'none' : '0 0 20px rgba(245,158,11,0.35)',
              }}
            >
              {loading ? '⏳ Generating infographic...' : '✨ Generate Infographic'}
            </button>

            {error && (
              <p className="text-sm rounded-xl p-3" style={{ color: '#F87171', backgroundColor: 'rgba(239,68,68,0.1)' }}>
                ❌ {error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">🖼 {result.title}</h2>
            <p className="text-sm" style={{ color: '#94A3B8' }}>
              {result.sections?.length} sections • Download karo ya share karo
            </p>
          </div>
          <InfographicViewer data={result} />
        </div>
      )}
    </div>
  )
}
