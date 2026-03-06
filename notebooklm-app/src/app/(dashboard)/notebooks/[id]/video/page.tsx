'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { AnimatedVideoPlayer } from '@/components/AnimatedVideoPlayer'

export default function VideoPage() {
  const { id } = useParams()
  const [topic, setTopic] = useState('')
  const [slideCount, setSlideCount] = useState(6)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch(`/api/notebooks/${id}/video`, {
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
    <div className="min-h-screen p-8 max-w-5xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-white">🎬 Animated Video</h1>
        {result && (
          <button onClick={() => setResult(null)} className="text-sm" style={{ color: '#94A3B8' }}>
            ← New Video
          </button>
        )}
      </div>
      <p className="mb-6" style={{ color: '#94A3B8' }}>
        AI apke notes se animated explainer video banayega — Canvas animation + voice narration + .webm download
      </p>

      {!result && (
        <div className="rounded-2xl p-6 mb-6 max-w-lg" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>Topic (optional)</label>
              <input
                type="text"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Photosynthesis, Newton's Laws..."
                className="w-full rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)' }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5" style={{ color: '#94A3B8' }}>
                Number of slides: <span style={{ color: '#A5B4FC' }}>{slideCount}</span>
              </label>
              <input
                type="range" min={3} max={10} value={slideCount}
                onChange={e => setSlideCount(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            {/* Feature highlights */}
            <div className="rounded-xl p-4 space-y-2" style={{ backgroundColor: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#6366F1' }}>Features</p>
              {[
                '🎨 Animated Canvas slides with bullet reveals',
                '🔊 AI voice narration (Hindi/English auto-detect)',
                '⏺ Record as .webm video file',
                '📱 Share on WhatsApp, YouTube or anywhere',
              ].map((f, i) => (
                <p key={i} className="text-sm" style={{ color: '#94A3B8' }}>{f}</p>
              ))}
            </div>

            <button
              onClick={generate}
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition-all"
              style={{ background: 'linear-gradient(135deg, #8B5CF6, #6366F1)', boxShadow: loading ? 'none' : '0 0 20px rgba(139,92,246,0.4)' }}
            >
              {loading ? '⏳ Generating video script...' : '✨ Generate Animated Video'}
            </button>
            {error && <p className="text-red-400 text-sm">{error}</p>}
          </div>
        </div>
      )}

      {result && (
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-white">🎬 {result.title}</h2>
            <p className="text-sm" style={{ color: '#94A3B8' }}>
              {result.slides.length} slides • Preview karke phir Record Video press karo
            </p>
          </div>
          <AnimatedVideoPlayer slides={result.slides} title={result.title} />
        </div>
      )}
    </div>
  )
}
