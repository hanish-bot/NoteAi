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
            className="px-3 py-1.5 bg-gray-100 rounded-lg disabled:opacity-40 hover:bg-gray-200 text-sm"
          >← Prev</button>
          <span className="text-sm text-gray-500">{current + 1} / {slides.length}</span>
          <button
            onClick={() => setCurrent(Math.min(slides.length - 1, current + 1))}
            disabled={current === slides.length - 1}
            className="px-3 py-1.5 bg-gray-100 rounded-lg disabled:opacity-40 hover:bg-gray-200 text-sm"
          >Next →</button>
        </div>
        <button
          onClick={downloadPPTX}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
        >
          ⬇ Download .pptx
        </button>
      </div>

      {/* Slide Preview */}
      <div className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-lg" style={{ aspectRatio: '16/9' }}>
        {/* Title bar */}
        <div className="bg-indigo-600 px-8 py-4">
          <h2 className="text-white font-bold text-2xl">{slide.title}</h2>
        </div>
        {/* Content */}
        <div className="p-8">
          <ul className="space-y-3">
            {slide.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3 text-gray-700">
                <span className="text-indigo-500 mt-0.5 text-lg">•</span>
                <span className="text-lg">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Speaker Note */}
      {slide.speakerNote && (
        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
          <strong>Speaker Note:</strong> {slide.speakerNote}
        </div>
      )}

      {/* Slide thumbnails strip */}
      <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
        {slides.map((s, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`flex-shrink-0 w-32 p-2 text-left rounded-lg border text-xs ${
              i === current ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className="font-semibold text-gray-800 truncate">{s.title}</div>
            <div className="text-gray-400 mt-1">{i + 1}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
