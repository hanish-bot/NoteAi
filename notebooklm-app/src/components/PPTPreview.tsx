'use client'
import { useState } from 'react'

interface Slide {
  title: string
  bullets: string[]
  speakerNote?: string
}

interface PPTPreviewProps {
  slides: Slide[]
  title: string
  pptxBase64: string
  filename: string
}

export function PPTPreview({ slides, title, pptxBase64, filename }: PPTPreviewProps) {
  const [current, setCurrent] = useState(0)

  function downloadPPTX() {
    const bytes = atob(pptxBase64)
    const arr = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
    const blob = new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const slide = slides[current]

  return (
    <div className="max-w-4xl mx-auto">
      {/* Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrent(Math.max(0, current - 1))}
            disabled={current === 0}
            className="px-3 py-1.5 rounded-lg disabled:opacity-40 text-sm font-medium transition-all"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)' }}
            onMouseEnter={e => { if (!e.currentTarget.disabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.12)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.08)' }}
          >← Prev</button>
          <span className="text-sm" style={{ color: '#94A3B8' }}>{current + 1} / {slides.length}</span>
          <button
            onClick={() => setCurrent(Math.min(slides.length - 1, current + 1))}
            disabled={current === slides.length - 1}
            className="px-3 py-1.5 rounded-lg disabled:opacity-40 text-sm font-medium transition-all"
            style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)' }}
            onMouseEnter={e => { if (!e.currentTarget.disabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.12)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.08)' }}
          >Next →</button>
        </div>
        <button
          onClick={downloadPPTX}
          className="flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-medium transition-all"
          style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', boxShadow: '0 0 15px rgba(99,102,241,0.3)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 0 25px rgba(99,102,241,0.5)' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 0 15px rgba(99,102,241,0.3)' }}
        >
          ⬇ Download .pptx
        </button>
      </div>

      {/* Slide Preview */}
      <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ aspectRatio: '16/9', border: '2px solid rgba(99,102,241,0.3)' }}>
        {/* Title bar */}
        <div className="px-8 py-5" style={{ background: 'linear-gradient(135deg, #4F46E5, #6D28D9)' }}>
          <h2 className="text-white font-bold text-2xl">{slide.title}</h2>
        </div>
        {/* Content */}
        <div className="p-8" style={{ backgroundColor: '#1E1B4B', minHeight: '68%' }}>
          <ul className="space-y-3">
            {slide.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3 text-lg">
                <span className="mt-0.5 text-lg" style={{ color: '#818CF8' }}>•</span>
                <span style={{ color: '#E2E8F0' }}>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Speaker Note */}
      {slide.speakerNote && (
        <div className="mt-3 p-3 rounded-xl text-sm" style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#FCD34D' }}>
          <strong>Speaker Note:</strong> {slide.speakerNote}
        </div>
      )}

      {/* Slide thumbnails strip */}
      <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
        {slides.map((s, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className="flex-shrink-0 w-32 p-2 text-left rounded-xl text-xs transition-all"
            style={i === current
              ? { border: '2px solid #6366F1', backgroundColor: 'rgba(99,102,241,0.15)', color: '#A5B4FC' }
              : { border: '1px solid rgba(99,102,241,0.2)', backgroundColor: '#1A1A35', color: '#94A3B8' }}
            onMouseEnter={e => { if (i !== current) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.4)' }}
            onMouseLeave={e => { if (i !== current) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.2)' }}
          >
            <div className="font-semibold truncate" style={{ color: i === current ? '#A5B4FC' : '#E2E8F0' }}>{s.title}</div>
            <div className="mt-1" style={{ color: '#64748B' }}>{i + 1}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
